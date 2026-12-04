#ifndef ORCI_PHOTONUCLEAR_BIASING_OPERATOR_HH
#define ORCI_PHOTONUCLEAR_BIASING_OPERATOR_HH

#include "G4VBiasingOperator.hh"
#include "globals.hh"
#include <map>

class G4BOptnChangeCrossSection;
class G4ParticleDefinition;

namespace orci {

// Exact weight-preserving cross-section biasing operator (Geant4 GB01 pattern)
// for gamma photonNuclear interactions in LINAC-head high-Z components.
class PhotoNuclearBiasingOperator : public G4VBiasingOperator {
public:
    explicit PhotoNuclearBiasingOperator(G4double biasFactor,
                                         const G4String& name = "ORCI_PhotoNuclearBias");
    ~PhotoNuclearBiasingOperator() override;

    void StartRun() override;

private:
    G4VBiasingOperation* ProposeOccurenceBiasingOperation(
        const G4Track* track,
        const G4BiasingProcessInterface* callingProcess) override;

    G4VBiasingOperation* ProposeFinalStateBiasingOperation(
        const G4Track*, const G4BiasingProcessInterface*) override { return nullptr; }
    G4VBiasingOperation* ProposeNonPhysicsBiasingOperation(
        const G4Track*, const G4BiasingProcessInterface*) override { return nullptr; }

    void OperationApplied(const G4BiasingProcessInterface* callingProcess,
                          G4BiasingAppliedCase biasingCase,
                          G4VBiasingOperation* occurenceOperationApplied,
                          G4double weightForOccurenceInteraction,
                          G4VBiasingOperation* finalStateOperationApplied,
                          const G4VParticleChange* particleChangeProduced) override;

    G4double fBiasFactor = 1.0;
    const G4ParticleDefinition* fGammaDef = nullptr;
    std::map<const G4BiasingProcessInterface*, G4BOptnChangeCrossSection*> fOperations;
};

} // namespace orci

#endif // ORCI_PHOTONUCLEAR_BIASING_OPERATOR_HH
