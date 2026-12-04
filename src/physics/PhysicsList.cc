#include "physics/PhysicsList.hh"

#include "G4EmParameters.hh"
#include "G4EmStandardPhysics_option4.hh"
#include "G4Gamma.hh"
#include "G4GenericBiasingPhysics.hh"
#include "G4GenericMessenger.hh"
#include "G4ProcessManager.hh"
#include "G4ProcessVector.hh"
#include "G4ProductionCuts.hh"
#include "G4RegionStore.hh"
#include "G4SystemOfUnits.hh"
#include "G4ThermalNeutrons.hh"
#include "G4Threading.hh"

namespace orci {

PhysicsList::PhysicsList(G4int verbose)
    : QGSP_BIC_HP(verbose) {
    // 1. Replace default EM with Option4 (medical physics standard for bremsstrahlung & MSC)
    ReplacePhysics(new G4EmStandardPhysics_option4(verbose));

    // 2. Enable High-Precision Thermal Neutron Scattering S(alpha, beta) below 4 eV
    RegisterPhysics(new G4ThermalNeutrons(verbose));

    // 3. Register Geant4 Generic Biasing wrapper for exact weight-preserving photonNuclear biasing
    auto* biasingPhysics = new G4GenericBiasingPhysics("ORCI_Biasing");
    biasingPhysics->PhysicsBias("gamma", {"photonNuclear"});
    RegisterPhysics(biasingPhysics);

    // Disable G4GammaGeneralProcess wrapper AFTER EmOption4 so photonNuclear is exposed
    // directly on G4Gamma for exact Generic Biasing and creator-process attribution
    G4EmParameters::Instance()->SetGeneralProcessActive(false);

    DefineCommands();
}

PhysicsList::~PhysicsList() = default;

void PhysicsList::DefineCommands() {
    fMessenger = std::make_unique<G4GenericMessenger>(
        this, "/orci/physics/", "ORCI photoneutron physics controls");

    auto& biasCmd = fMessenger->DeclareMethod(
        "photoNuclearBias", &PhysicsList::SetPhotoNuclearBiasFactor,
        "Cross-section biasing factor (>= 1.0) for gamma photonNuclear reactions (set BEFORE /run/initialize).");
    biasCmd.SetParameterName("factor", false);
    biasCmd.SetRange("factor >= 1.0");
    biasCmd.SetStates(G4State_PreInit);
}

void PhysicsList::SetPhotoNuclearBiasFactor(G4double factor) {
    fPhotoNuclearBiasFactor = factor;
}

void PhysicsList::ConstructProcess() {
    G4EmParameters::Instance()->SetGeneralProcessActive(false);
    QGSP_BIC_HP::ConstructProcess();
    ApplyPhotoNuclearBias();
}

void PhysicsList::ApplyPhotoNuclearBias() {
    auto* pManager = G4Gamma::Gamma()->GetProcessManager();
    if (!pManager) {
        G4cerr << "[ORCI-Physics] ERROR: Gamma process manager not found!" << G4endl;
        return;
    }

    auto* pList = pManager->GetProcessList();
    G4bool foundPhotoNuclear = false;

    for (G4int i = 0; i < static_cast<G4int>(pList->size()); ++i) {
        auto* proc = (*pList)[i];
        if (proc && (proc->GetProcessName() == "photonNuclear" ||
                     proc->GetProcessName() == "biasWrapper(photonNuclear)")) {
            foundPhotoNuclear = true;
            if (!G4Threading::IsWorkerThread()) {
                G4cout << "[ORCI-Physics] Verified gamma process '" << proc->GetProcessName()
                       << "' active. Weight-preserving Generic Biasing factor = "
                       << fPhotoNuclearBiasFactor << G4endl;
            }
        }
    }

    if (!foundPhotoNuclear && !G4Threading::IsWorkerThread()) {
        G4cerr << "[ORCI-Physics] WARNING: 'photonNuclear' process NOT found on G4Gamma!" << G4endl;
    }
}

void PhysicsList::SetCuts() {
    // Global default cut: 1.0 mm (air / water phantom)
    SetDefaultCutValue(1.0 * mm);
    SetCutsWithDefault();

    // Fine 0.1 mm cut inside tungsten/copper accelerator-head components
    auto* headRegion = G4RegionStore::GetInstance()->GetRegion("LinacHeadRegion", false);
    if (headRegion) {
        auto* cuts = new G4ProductionCuts();
        cuts->SetProductionCut(0.1 * mm, G4ProductionCuts::GetIndex("gamma"));
        cuts->SetProductionCut(0.1 * mm, G4ProductionCuts::GetIndex("e-"));
        cuts->SetProductionCut(0.1 * mm, G4ProductionCuts::GetIndex("e+"));
        headRegion->SetProductionCuts(cuts);
    }
}

} // namespace orci
