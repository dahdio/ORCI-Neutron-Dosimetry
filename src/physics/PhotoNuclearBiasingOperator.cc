#include "physics/PhotoNuclearBiasingOperator.hh"

#include "G4BiasingProcessInterface.hh"
#include "G4BOptnChangeCrossSection.hh"
#include "G4Gamma.hh"
#include "G4Track.hh"
#include "G4VProcess.hh"

namespace orci {

PhotoNuclearBiasingOperator::PhotoNuclearBiasingOperator(G4double biasFactor, const G4String& name)
    : G4VBiasingOperator(name), fBiasFactor(biasFactor), fGammaDef(G4Gamma::Gamma()) {}

PhotoNuclearBiasingOperator::~PhotoNuclearBiasingOperator() {
    for (auto& kv : fOperations) {
        delete kv.second;
    }
    fOperations.clear();
}

void PhotoNuclearBiasingOperator::StartRun() {
    if (fBiasFactor <= 1.0) return;

    const auto* pManager = fGammaDef->GetProcessManager();
    const auto* sharedData = G4BiasingProcessInterface::GetSharedData(pManager);
    if (!sharedData) return;

    for (const auto* wrapper : sharedData->GetPhysicsBiasingProcessInterfaces()) {
        if (!wrapper || !wrapper->GetWrappedProcess()) continue;
        const G4String pname = wrapper->GetWrappedProcess()->GetProcessName();
        if (pname == "photonNuclear" && fOperations.find(wrapper) == fOperations.end()) {
            fOperations[wrapper] = new G4BOptnChangeCrossSection("changeXS_" + pname);
        }
    }
}

G4VBiasingOperation* PhotoNuclearBiasingOperator::ProposeOccurenceBiasingOperation(
    const G4Track* track,
    const G4BiasingProcessInterface* callingProcess) {
    if (fBiasFactor <= 1.0 || track->GetDefinition() != fGammaDef) {
        return nullptr;
    }

    auto it = fOperations.find(callingProcess);
    if (it == fOperations.end()) {
        return nullptr;
    }

    auto* op = it->second;
    const G4double analogIntLen = callingProcess->GetWrappedProcess()->GetCurrentInteractionLength();
    if (analogIntLen <= 0.0 || analogIntLen >= DBL_MAX / 10.0) {
        return nullptr;
    }

    const G4double analogXS = 1.0 / analogIntLen;

    // Resample if this is a fresh step or if the previous step triggered an interaction
    const auto* prevOp = callingProcess->GetPreviousOccurenceBiasingOperation();
    if (prevOp == nullptr) {
        op->SetBiasedCrossSection(fBiasFactor * analogXS);
        op->Sample();
    } else if (prevOp == op) {
        if (op->GetInteractionOccured()) {
            op->SetBiasedCrossSection(fBiasFactor * analogXS);
            op->Sample();
        } else {
            op->UpdateForStep(callingProcess->GetPreviousStepSize());
            op->SetBiasedCrossSection(fBiasFactor * analogXS, true);
        }
    } else {
        return nullptr;
    }

    return op;
}

void PhotoNuclearBiasingOperator::OperationApplied(
    const G4BiasingProcessInterface*,
    G4BiasingAppliedCase,
    G4VBiasingOperation* occurenceOperationApplied,
    G4double,
    G4VBiasingOperation*,
    const G4VParticleChange*) {
    if (auto* changeXS = dynamic_cast<G4BOptnChangeCrossSection*>(occurenceOperationApplied)) {
        changeXS->SetInteractionOccured();
    }
}

} // namespace orci
