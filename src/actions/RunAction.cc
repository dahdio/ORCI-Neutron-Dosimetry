#include "actions/RunAction.hh"
#include "geometry/DetectorConstruction.hh"
#include "physics/PhysicsList.hh"
#include "source/PhaseSpaceSource.hh"

#include "G4AccumulableManager.hh"
#include "G4AnalysisManager.hh"
#include "G4GenericMessenger.hh"
#include "G4Run.hh"
#include "G4SystemOfUnits.hh"
#include "G4Threading.hh"

#include <filesystem>
#include <fstream>
#include <iomanip>

namespace orci {

G4String RunAction::sBaseDir = "";
G4String RunAction::sOutputPrefix = "output/neutron_spectra/orci_run";
G4String RunAction::sOutputFormat = "csv";
G4String RunAction::sPhaseSpacePrefix = "output/neutron_spectra/vitalbeam_15MV";
G4double RunAction::sGantryAngleDeg = 0.0;
RoomScorer RunAction::sMasterRoomScorer;

G4String RunAction::ResolvePath(const G4String& path) {
    namespace fs = std::filesystem;
    fs::path p(static_cast<const std::string&>(path));
    if (p.is_relative() && !sBaseDir.empty()) {
        p = fs::path(static_cast<const std::string&>(sBaseDir)) / p;
    }
    return G4String(p.lexically_normal().generic_string());
}

RunAction::RunAction(const DetectorConstruction* detector, const PhysicsList* physics)
    : fDetector(detector), fPhysics(physics) {
    auto* accMgr = G4AccumulableManager::Instance();
    accMgr->Register(fBornWeightTotal);
    accMgr->Register(fBornRawTotal);
    accMgr->Register(fBornTargetW);
    accMgr->Register(fBornTargetCu);
    accMgr->Register(fBornPrimaryCol);
    accMgr->Register(fBornFlatFilter);
    accMgr->Register(fBornJaws);
    accMgr->Register(fBornShielding);
    accMgr->Register(fBornOther);
    accMgr->Register(fHeadCaptureWeight);
    accMgr->Register(fLeakWeightTotal);
    accMgr->Register(fLeakRawTotal);
    accMgr->Register(fIsoEdepWeighted);

    auto* anaMgr = G4AnalysisManager::Instance();
    anaMgr->SetVerboseLevel(1);

    // Stage A Ntuple 0: Photoneutron births inside LINAC head
    anaMgr->CreateNtuple("photoneutron_births", "Photoneutron Birth Vertices");
    anaMgr->CreateNtupleIColumn("event_id");
    anaMgr->CreateNtupleDColumn("x_cm");
    anaMgr->CreateNtupleDColumn("y_cm");
    anaMgr->CreateNtupleDColumn("z_cm");
    anaMgr->CreateNtupleDColumn("dir_x");
    anaMgr->CreateNtupleDColumn("dir_y");
    anaMgr->CreateNtupleDColumn("dir_z");
    anaMgr->CreateNtupleDColumn("E_kin_MeV");
    anaMgr->CreateNtupleDColumn("weight");
    anaMgr->CreateNtupleIColumn("component_id");
    anaMgr->FinishNtuple(0);

    // Stage A Ntuple 1: Escaping neutrons crossing LeakageShell
    anaMgr->CreateNtuple("leakage_neutrons", "Head Leakage Neutrons Phase Space");
    anaMgr->CreateNtupleIColumn("event_id");
    anaMgr->CreateNtupleDColumn("x_cm");
    anaMgr->CreateNtupleDColumn("y_cm");
    anaMgr->CreateNtupleDColumn("z_cm");
    anaMgr->CreateNtupleDColumn("dir_x");
    anaMgr->CreateNtupleDColumn("dir_y");
    anaMgr->CreateNtupleDColumn("dir_z");
    anaMgr->CreateNtupleDColumn("E_kin_MeV");
    anaMgr->CreateNtupleDColumn("weight");
    anaMgr->FinishNtuple(1);

    if (IsMaster()) {
        DefineCommands();
    }
}

RunAction::~RunAction() = default;

void RunAction::DefineCommands() {
    fOutputMessenger = std::make_unique<G4GenericMessenger>(
        this, "/orci/output/", "ORCI output file controls");
    fOutputMessenger->DeclareMethod("prefix", &RunAction::SetOutputPrefix,
                                    "Output file path prefix (without extension).");
    fOutputMessenger->DeclareMethod("format", &RunAction::SetOutputFormat,
                                    "Output ntuple format for Stage A: csv or root.");

    fSourceMessenger = std::make_unique<G4GenericMessenger>(
        this, "/orci/source/", "ORCI Stage B phase-space source controls");
    fSourceMessenger->DeclareMethod("phaseSpacePrefix", &RunAction::SetPhaseSpacePrefix,
                                    "Stage A output prefix to load leakage_neutrons CSVs from.");
    auto& gantryCmd = fSourceMessenger->DeclareMethod(
        "gantryAngleDeg", &RunAction::SetGantryAngleDeg,
        "Gantry rotation angle in degrees around couch Y-axis (0=down, 90=toward maze).");
    gantryCmd.SetParameterName("angleDeg", false);
}

void RunAction::BeginOfRunAction(const G4Run*) {
    namespace fs = std::filesystem;
    if (!sBaseDir.empty()) {
        std::error_code ec;
        fs::current_path(fs::path(static_cast<const std::string&>(sBaseDir)), ec);
    }

    if (fDetector && fDetector->IsRoomMode()) {
        fRoomScorer.Reset();
        if (IsMaster()) {
            sMasterRoomScorer.Reset();
            PhaseSpaceSource::Instance()->LoadFromPrefix(ResolvePath(sPhaseSpacePrefix));
        }
        return;
    }

    G4AccumulableManager::Instance()->Reset();

    const G4String resolvedPrefix = ResolvePath(sOutputPrefix);
    {
        std::error_code ec;
        fs::path parent = fs::path(static_cast<const std::string&>(resolvedPrefix)).parent_path();
        if (!parent.empty()) {
            fs::create_directories(parent, ec);
        }
    }

    auto* anaMgr = G4AnalysisManager::Instance();
    anaMgr->SetDefaultFileType(sOutputFormat);
    anaMgr->SetNtupleMerging(sOutputFormat == "root");
    anaMgr->OpenFile(resolvedPrefix);
}

void RunAction::EndOfRunAction(const G4Run* run) {
    const G4int nEvents = run->GetNumberOfEvent();

    if (fDetector && fDetector->IsRoomMode()) {
        if (!IsMaster() || !G4Threading::IsMultithreadedApplication()) {
            sMasterRoomScorer.MergeFrom(fRoomScorer);
        }
        if (IsMaster() && nEvents > 0) {
            const auto* phsp = PhaseSpaceSource::Instance();
            StageBRunMetadata meta;
            meta.nStageBEvents = nEvents;
            meta.nStageAElectrons = phsp->StageAPrimaryElectrons();
            meta.nStageAPhspRecords = static_cast<G4int>(phsp->Size());
            meta.stageATotalLeakedWeight = phsp->TotalWeight();
            meta.stageASourceRelUnc = phsp->SourceRelUnc();
            meta.stageAIsoDoseGyPerE = phsp->StageAIsoDoseGyPerE();
            meta.gantryAngleDeg = sGantryAngleDeg;
            meta.concreteHFraction = fDetector->GetConcreteHFraction();
            meta.phaseSpacePrefix = phsp->LoadedPrefix();
            meta.phantomMode = fDetector->GetPhantomMode();
            meta.organMassesKg = fDetector->GetOrganMassesKg();
            const G4String resolvedOut = ResolvePath(sOutputPrefix);
            std::error_code ec;
            auto parent = std::filesystem::path(static_cast<const std::string&>(resolvedOut)).parent_path();
            if (!parent.empty()) {
                std::filesystem::create_directories(parent, ec);
            }
            sMasterRoomScorer.WriteOutputs(resolvedOut, meta);
        }
        return;
    }

    auto* anaMgr = G4AnalysisManager::Instance();
    anaMgr->Write();
    anaMgr->CloseFile();

    G4AccumulableManager::Instance()->Merge();

    if (IsMaster() && nEvents > 0) {
        const G4double bornW = fBornWeightTotal.GetValue();
        const G4double capW  = fHeadCaptureWeight.GetValue();
        const G4double leakW = fLeakWeightTotal.GetValue();
        const G4double qnPerE = bornW / static_cast<G4double>(nEvents);

        const G4double voxelMassKg = fDetector->GetIsoDoseVoxelMass() / kg;
        const G4double edepJoules  = fIsoEdepWeighted.GetValue() / joule;
        const G4double doseGyPerE  = (voxelMassKg > 0.0)
            ? (edepJoules / voxelMassKg) / static_cast<G4double>(nEvents)
            : 0.0;
        const G4double qnPerGy = (doseGyPerE > 0.0) ? (qnPerE / doseGyPerE) : 0.0;
        const G4double leakFrac = (bornW > 0.0) ? (leakW / bornW) : 0.0;
        const G4double capFrac  = (bornW > 0.0) ? (capW / bornW) : 0.0;

        G4cout << "\n================ ORCI STAGE A RUN SUMMARY ================\n"
               << "  Primary Electrons (N)     : " << nEvents << "\n"
               << "  Field Size [cm x cm]      : " << std::fixed << std::setprecision(1)
               << fDetector->GetFieldSizeCm() << " x " << fDetector->GetFieldSizeCm() << "\n"
               << "  PhotoNuclear Bias Factor  : " << fPhysics->GetPhotoNuclearBiasFactor() << "\n"
               << "  Photoneutrons Born (raw)  : " << fBornRawTotal.GetValue() << "\n"
               << "  Photoneutrons Born (wt)   : " << std::scientific << std::setprecision(4) << bornW << "\n"
               << "  Captured in Head (wt)     : " << capW << " (" << std::fixed << std::setprecision(1)
               << (100.0 * capFrac) << "%)\n"
               << "  Neutrons Escaping (raw)   : " << fLeakRawTotal.GetValue() << "\n"
               << "  Neutrons Escaping (wt)    : " << std::scientific << std::setprecision(4) << leakW
               << " (" << std::fixed << std::setprecision(1) << (100.0 * leakFrac) << "%)\n"
               << "  Source Strength Q_n [n/e-]: " << std::scientific << std::setprecision(4) << qnPerE << "\n"
               << "  Iso Voxel Dose [Gy/e-]    : " << doseGyPerE << "\n"
               << "  Normalized Yield [n/Gy]   : " << qnPerGy << "\n"
               << "==========================================================\n" << G4endl;

        WriteSummaryJson(nEvents);
    }
}

void RunAction::WriteSummaryJson(G4int nEvents) const {
    const G4double bornW = fBornWeightTotal.GetValue();
    const G4double capW  = fHeadCaptureWeight.GetValue();
    const G4double leakW = fLeakWeightTotal.GetValue();
    const G4double qnPerE = bornW / static_cast<G4double>(nEvents);
    const G4double voxelMassKg = fDetector->GetIsoDoseVoxelMass() / kg;
    const G4double edepJoules  = fIsoEdepWeighted.GetValue() / joule;
    const G4double doseGyPerE  = (voxelMassKg > 0.0)
        ? (edepJoules / voxelMassKg) / static_cast<G4double>(nEvents)
        : 0.0;
    const G4double qnPerGy  = (doseGyPerE > 0.0) ? (qnPerE / doseGyPerE) : 0.0;
    const G4double leakFrac = (bornW > 0.0) ? (leakW / bornW) : 0.0;
    const G4double capFrac  = (bornW > 0.0) ? (capW / bornW) : 0.0;

    const G4String jsonPath = ResolvePath(sOutputPrefix) + "_summary.json";
    std::ofstream out(jsonPath);
    if (!out) return;

    out << std::scientific << std::setprecision(6);
    out << "{\n"
        << "  \"n_primary_electrons\": " << nEvents << ",\n"
        << "  \"field_size_cm\": " << std::fixed << std::setprecision(2) << fDetector->GetFieldSizeCm() << ",\n"
        << std::scientific << std::setprecision(6)
        << "  \"photo_nuclear_bias_factor\": " << fPhysics->GetPhotoNuclearBiasFactor() << ",\n"
        << "  \"photoneutrons_born_raw\": " << fBornRawTotal.GetValue() << ",\n"
        << "  \"photoneutrons_born_weighted\": " << bornW << ",\n"
        << "  \"neutrons_captured_head_weighted\": " << capW << ",\n"
        << "  \"head_capture_fraction\": " << capFrac << ",\n"
        << "  \"source_strength_Qn_n_per_e\": " << qnPerE << ",\n"
        << "  \"neutrons_leaked_raw\": " << fLeakRawTotal.GetValue() << ",\n"
        << "  \"neutrons_leaked_weighted\": " << leakW << ",\n"
        << "  \"leakage_fraction\": " << leakFrac << ",\n"
        << "  \"iso_voxel_mass_kg\": " << voxelMassKg << ",\n"
        << "  \"iso_photon_dose_Gy_per_e\": " << doseGyPerE << ",\n"
        << "  \"normalized_Qn_n_per_Gy\": " << qnPerGy << ",\n"
        << "  \"component_yields_weighted\": {\n"
        << "    \"Target_W\": " << fBornTargetW.GetValue() << ",\n"
        << "    \"Target_Cu\": " << fBornTargetCu.GetValue() << ",\n"
        << "    \"PrimaryCollimator_W\": " << fBornPrimaryCol.GetValue() << ",\n"
        << "    \"FlatteningFilter_Cu\": " << fBornFlatFilter.GetValue() << ",\n"
        << "    \"SecondaryJaws_W\": " << fBornJaws.GetValue() << ",\n"
        << "    \"HeadShielding_Pb\": " << fBornShielding.GetValue() << ",\n"
        << "    \"Other\": " << fBornOther.GetValue() << "\n"
        << "  }\n"
        << "}\n";
}

void RunAction::RecordPhotoneutronBirth(HeadComponentId comp, G4double weight) {
    fBornWeightTotal += weight;
    fBornRawTotal += 1;
    switch (comp) {
        case HeadComponentId::TargetW:           fBornTargetW += weight; break;
        case HeadComponentId::TargetCu:          fBornTargetCu += weight; break;
        case HeadComponentId::PrimaryCollimator: fBornPrimaryCol += weight; break;
        case HeadComponentId::FlatteningFilter:  fBornFlatFilter += weight; break;
        case HeadComponentId::SecondaryJaws:     fBornJaws += weight; break;
        case HeadComponentId::HeadShielding:     fBornShielding += weight; break;
        default:                                 fBornOther += weight; break;
    }
}

void RunAction::RecordHeadCapture(G4double weight) {
    fHeadCaptureWeight += weight;
}

void RunAction::RecordLeakageNeutron(G4double weight) {
    fLeakWeightTotal += weight;
    fLeakRawTotal += 1;
}

void RunAction::AddIsoVoxelEdep(G4double edepWeighted) {
    fIsoEdepWeighted += edepWeighted;
}

} // namespace orci
