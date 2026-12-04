#include "source/PrimaryGeneratorAction.hh"
#include "actions/RunAction.hh"
#include "geometry/DetectorConstruction.hh"
#include "source/PhaseSpaceSource.hh"

#include "G4Event.hh"
#include "G4GeneralParticleSource.hh"
#include "G4Neutron.hh"
#include "G4ParticleGun.hh"
#include "G4ParticleTable.hh"
#include "G4PrimaryVertex.hh"
#include "G4Run.hh"
#include "G4RunManager.hh"
#include "G4SystemOfUnits.hh"

namespace orci {

PrimaryGeneratorAction::PrimaryGeneratorAction(const DetectorConstruction* detector)
    : fDetector(detector),
      fGPS(std::make_unique<G4GeneralParticleSource>()),
      fGun(std::make_unique<G4ParticleGun>(1)) {
    // Stage A default GPS electron beam
    auto* electron = G4ParticleTable::GetParticleTable()->FindParticle("e-");
    fGPS->SetParticleDefinition(electron);

    auto* posDist = fGPS->GetCurrentSource()->GetPosDist();
    posDist->SetPosDisType("Beam");
    posDist->SetPosDisShape("Circle");
    posDist->SetCentreCoords(G4ThreeVector(0., 0., 102.0 * cm));
    posDist->SetBeamSigmaInR(1.2 * mm);

    auto* angDist = fGPS->GetCurrentSource()->GetAngDist();
    angDist->SetParticleMomentumDirection(G4ThreeVector(0., 0., -1.));

    auto* eneDist = fGPS->GetCurrentSource()->GetEneDist();
    eneDist->SetEnergyDisType("Gauss");
    eneDist->SetMonoEnergy(15.2 * MeV);
    eneDist->SetBeamSigmaInE(0.30 * MeV);

    // Stage B default neutron gun (parameters populated per event from PhaseSpaceSource)
    fGun->SetParticleDefinition(G4Neutron::NeutronDefinition());
}

PrimaryGeneratorAction::~PrimaryGeneratorAction() = default;

void PrimaryGeneratorAction::GeneratePrimaries(G4Event* event) {
    if (fDetector && fDetector->IsRoomMode()) {
        auto* phsp = PhaseSpaceSource::Instance();
        if (!phsp->IsLoaded()) {
            return;
        }
        const auto* run = G4RunManager::GetRunManager()->GetCurrentRun();
        const G4int nStageB = (run && run->GetNumberOfEventToBeProcessed() > 0)
            ? run->GetNumberOfEventToBeProcessed()
            : 1;

        G4double scaledWeight = 1.0;
        const auto& p = phsp->SampleParticle(scaledWeight, nStageB);

        G4ThreeVector pos(p.x_cm * cm, p.y_cm * cm, p.z_cm * cm);
        G4ThreeVector dir(p.dir_x, p.dir_y, p.dir_z);
        PhaseSpaceSource::ApplyGantryRotation(pos, dir, RunAction::GetGantryAngleDeg());

        fGun->SetParticlePosition(pos);
        fGun->SetParticleMomentumDirection(dir);
        fGun->SetParticleEnergy(p.ekin_MeV * MeV);
        fGun->GeneratePrimaryVertex(event);

        if (auto* vtx = event->GetPrimaryVertex(0)) {
            vtx->SetWeight(scaledWeight);
        }
        return;
    }

    fGPS->GeneratePrimaryVertex(event);
}

} // namespace orci
