#ifndef ORCI_PHYSICS_LIST_HH
#define ORCI_PHYSICS_LIST_HH

#include "QGSP_BIC_HP.hh"
#include "globals.hh"
#include <memory>

class G4GenericMessenger;

namespace orci {

class PhysicsList : public QGSP_BIC_HP {
public:
    explicit PhysicsList(G4int verbose = 1);
    ~PhysicsList() override;

    void ConstructProcess() override;
    void SetCuts() override;

    void SetPhotoNuclearBiasFactor(G4double factor);
    G4double GetPhotoNuclearBiasFactor() const { return fPhotoNuclearBiasFactor; }

private:
    void DefineCommands();
    void ApplyPhotoNuclearBias();

    G4double fPhotoNuclearBiasFactor = 1.0;
    std::unique_ptr<G4GenericMessenger> fMessenger;
};

} // namespace orci

#endif // ORCI_PHYSICS_LIST_HH
