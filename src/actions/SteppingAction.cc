#include "actions/SteppingAction.hh"
#include "actions/TrackInformation.hh"
#include "geometry/DetectorConstruction.hh"

#include "G4AnalysisManager.hh"
#include "G4Event.hh"
#include "G4EventManager.hh"
#include "G4Gamma.hh"
#include "G4Neutron.hh"
#include "G4Step.hh"
#include "G4SystemOfUnits.hh"
#include "G4Track.hh"
#include "G4VProcess.hh"

namespace orci {

SteppingAction::SteppingAction(const DetectorConstruction* detector, RunAction* runAction)
    : fDetector(detector), fRunAction(runAction) {}

HeadComponentId SteppingAction::ClassifyVolume(const G4String& name) {
    if (name == "Target_W")                                          return HeadComponentId::TargetW;
    if (name == "Target_Cu")                                         return HeadComponentId::TargetCu;
    if (name == "PrimaryCollimator_W")                               return HeadComponentId::PrimaryCollimator;
    if (name == "FlatteningFilter_Cu")                               return HeadComponentId::FlatteningFilter;
    if (name == "Jaw_Y" || name == "Jaw_X")                          return HeadComponentId::SecondaryJaws;
    if (name == "HeadShielding_Barrel_Pb" || name == "HeadShielding_Cap_Pb")
                                                                     return HeadComponentId::HeadShielding;
    return HeadComponentId::Other;
}

void SteppingAction::UserSteppingAction(const G4Step* step) {
    const auto* track  = step->GetTrack();
    const auto* def    = track->GetDefinition();
    const auto* prePt  = step->GetPreStepPoint();
    const auto* postPt = step->GetPostStepPoint();
    const G4double weight = track->GetWeight();

    auto* preVol = prePt->GetTouchableHandle()->GetVolume();
    if (!preVol) return;
    auto* preLV = preVol->GetLogicalVolume();

    // =========================================================================
    // STAGE B: ORCI TREATMENT ROOM TRANSPORT & SPATIAL DOSIMETRY SCORING
    // =========================================================================
    if (fDetector->IsRoomMode()) {
        auto& scorer = fRunAction->GetRoomScorer();

        // Score total neutron-induced energy deposition (recoil protons, alphas, capture gammas)
        // inside anthropomorphic human phantom organs when present
        const int organIdx = fDetector->GetOrganIndex(preLV);
        if (organIdx >= 0) {
            const G4double edep = step->GetTotalEnergyDeposit();
            if (edep > 0.0) {
                scorer.ScoreOrganEdep(organIdx, edep / joule, weight);
            }
        }

        const G4bool isNeutron = (def == G4Neutron::NeutronDefinition());
        const G4bool isGamma   = (def == G4Gamma::GammaDefinition());
        if (!isNeutron && !isGamma) return;
        const G4double stepLenCm = step->GetStepLength() / cm;
        const G4double ekinMeV   = prePt->GetKineticEnergy() / MeV;

        G4bool hasScattered = false;
        if (isNeutron) {
            auto* info = dynamic_cast<TrackInformation*>(track->GetUserInformation());
            if (!info) {
                info = new TrackInformation();
                const_cast<G4Track*>(track)->SetUserInformation(info);
            }
            hasScattered = info->HasScatteredInRoom();

            // Tag neutron as room-scattered on any non-transportation collision in room materials
            if (!hasScattered && fDetector->IsRoomScatterVolume(preLV)) {
                const auto* proc = postPt->GetProcessDefinedStep();
                if (proc && proc->GetProcessName() != "Transportation") {
                    info->SetScatteredInRoom(true);
                }
            }

            // Score 2D horizontal isocentre-plane fluence & H*(10) map
            if (stepLenCm > 0.0) {
                const auto mid = 0.5 * (prePt->GetPosition() + postPt->GetPosition());
                scorer.ScoreGridStep(mid.x() / cm, mid.y() / cm, mid.z() / cm,
                                     stepLenCm, ekinMeV, weight);
            }

            // Save representative 3D time-resolved trajectories (first 120 events, Mode A playback)
            const G4int eventId = G4EventManager::GetEventManager()->GetConstCurrentEvent()->GetEventID();
            if (eventId < 120 && track->GetParentID() == 0) {
                const G4int uid = eventId * 100 + track->GetTrackID();
                if (track->GetCurrentStepNumber() == 1) {
                    const auto p0 = prePt->GetPosition();
                    scorer.RecordTrajectoryPoint(uid, 2112, p0.x() / cm, p0.y() / cm, p0.z() / cm,
                                                 ekinMeV, prePt->GetGlobalTime() / ns, false, 0);
                }
                const auto* proc = postPt->GetProcessDefinedStep();
                if (proc && proc->GetProcessName() != "Transportation") {
                    const auto p1 = postPt->GetPosition();
                    const G4int interType = (proc->GetProcessName() == "nCapture" || track->GetTrackStatus() == fStopAndKill) ? 2 : 1;
                    scorer.RecordTrajectoryPoint(uid, 2112, p1.x() / cm, p1.y() / cm, p1.z() / cm,
                                                 postPt->GetKineticEnergy() / MeV,
                                                 postPt->GetGlobalTime() / ns,
                                                 info->HasScatteredInRoom(), interType);
                }
            }
        } else if (isGamma) {
            // Also record secondary capture gammas from first 40 room events for multi-species playback
            const G4int eventId = G4EventManager::GetEventManager()->GetConstCurrentEvent()->GetEventID();
            if (eventId < 40 && track->GetTrackID() < 50) {
                const G4int uid = eventId * 100 + track->GetTrackID();
                if (track->GetCurrentStepNumber() == 1) {
                    const auto p0 = prePt->GetPosition();
                    scorer.RecordTrajectoryPoint(uid, 22, p0.x() / cm, p0.y() / cm, p0.z() / cm,
                                                 ekinMeV, prePt->GetGlobalTime() / ns, true, 0);
                }
                const auto* proc = postPt->GetProcessDefinedStep();
                if (proc && proc->GetProcessName() != "Transportation") {
                    const auto p1 = postPt->GetPosition();
                    scorer.RecordTrajectoryPoint(uid, 22, p1.x() / cm, p1.y() / cm, p1.z() / cm,
                                                 postPt->GetKineticEnergy() / MeV,
                                                 postPt->GetGlobalTime() / ns, true, 1);
                }
            }
        }

        // Track-length fluence scoring inside P01..P11 air spheres (per-event variance tracked)
        const int sphereIdx = fDetector->GetScoringSphereIndex(preLV);
        if (sphereIdx >= 0 && stepLenCm > 0.0) {
            const G4int evId = G4EventManager::GetEventManager()->GetConstCurrentEvent()->GetEventID();
            scorer.ScoreSphereStep(sphereIdx, evId, stepLenCm,
                                   fDetector->GetScoringSphereVolumeCm3(sphereIdx),
                                   ekinMeV, weight, isNeutron, hasScattered);
        }
        return;
    }

    // =========================================================================
    // STAGE A: LINAC HEAD PHOTONEUTRON PRODUCTION & LEAKAGE PHASE SPACE
    // =========================================================================
    if (preLV == fDetector->GetIsoDoseVoxelLogical() && def != G4Neutron::NeutronDefinition()) {
        const G4double edep = step->GetTotalEnergyDeposit();
        if (edep > 0.0) {
            fRunAction->AddIsoVoxelEdep(edep * weight);
        }
    }

    if (def != G4Neutron::NeutronDefinition()) {
        return;
    }

    auto* anaMgr = G4AnalysisManager::Instance();
    const G4int eventId = G4EventManager::GetEventManager()->GetConstCurrentEvent()->GetEventID();

    // 1. Capture photoneutron birth strictly on step #1
    if (track->GetCurrentStepNumber() == 1) {
        const auto* creator = track->GetCreatorProcess();
        const G4String creatorName = creator ? creator->GetProcessName() : G4String("");
        if (creatorName == "photonNuclear" || creatorName == "biasWrapper(photonNuclear)") {
            const auto pos = track->GetVertexPosition();
            const auto dir = track->GetVertexMomentumDirection();
            const G4double ekin = track->GetVertexKineticEnergy();
            const G4String volName = track->GetLogicalVolumeAtVertex()
                ? track->GetLogicalVolumeAtVertex()->GetName()
                : G4String("Unknown");
            const auto comp = ClassifyVolume(volName);

            fRunAction->RecordPhotoneutronBirth(comp, weight);

            anaMgr->FillNtupleIColumn(0, 0, eventId);
            anaMgr->FillNtupleDColumn(0, 1, pos.x() / cm);
            anaMgr->FillNtupleDColumn(0, 2, pos.y() / cm);
            anaMgr->FillNtupleDColumn(0, 3, pos.z() / cm);
            anaMgr->FillNtupleDColumn(0, 4, dir.x());
            anaMgr->FillNtupleDColumn(0, 5, dir.y());
            anaMgr->FillNtupleDColumn(0, 6, dir.z());
            anaMgr->FillNtupleDColumn(0, 7, ekin / MeV);
            anaMgr->FillNtupleDColumn(0, 8, weight);
            anaMgr->FillNtupleIColumn(0, 9, static_cast<G4int>(comp));
            anaMgr->AddNtupleRow(0);
        }
    }

    // 2. Neutron radiative capture inside head components (Phase 4 balance)
    if (track->GetTrackStatus() == fStopAndKill) {
        const auto* proc = postPt->GetProcessDefinedStep();
        if (proc && proc->GetProcessName() == "nCapture") {
            const G4String vname = preLV->GetName();
            if (vname != "WaterPhantom" && vname != "IsoDoseVoxel" && vname != "World") {
                fRunAction->RecordHeadCapture(weight);
            }
        }
    }

    // 3. Record neutrons escaping outward across LeakageShell
    if (postPt->GetStepStatus() == fGeomBoundary) {
        auto* postVol = postPt->GetTouchableHandle()->GetVolume();
        if (postVol && postVol->GetLogicalVolume() == fDetector->GetLeakageShellLogical()) {
            const auto pos = postPt->GetPosition();
            const auto dir = postPt->GetMomentumDirection();
            const G4ThreeVector shellCenter(0., 0., 88.0 * cm);

            if ((pos - shellCenter).dot(dir) > 0.0) {
                fRunAction->RecordLeakageNeutron(weight);

                anaMgr->FillNtupleIColumn(1, 0, eventId);
                anaMgr->FillNtupleDColumn(1, 1, pos.x() / cm);
                anaMgr->FillNtupleDColumn(1, 2, pos.y() / cm);
                anaMgr->FillNtupleDColumn(1, 3, pos.z() / cm);
                anaMgr->FillNtupleDColumn(1, 4, dir.x());
                anaMgr->FillNtupleDColumn(1, 5, dir.y());
                anaMgr->FillNtupleDColumn(1, 6, dir.z());
                anaMgr->FillNtupleDColumn(1, 7, postPt->GetKineticEnergy() / MeV);
                anaMgr->FillNtupleDColumn(1, 8, weight);
                anaMgr->AddNtupleRow(1);
            }
        }
    }
}

} // namespace orci
