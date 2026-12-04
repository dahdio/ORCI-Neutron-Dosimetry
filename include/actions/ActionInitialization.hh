#ifndef ORCI_ACTION_INITIALIZATION_HH
#define ORCI_ACTION_INITIALIZATION_HH

#include "G4VUserActionInitialization.hh"

namespace orci {

class DetectorConstruction;
class PhysicsList;

class ActionInitialization : public G4VUserActionInitialization {
public:
    ActionInitialization(const DetectorConstruction* detector, const PhysicsList* physics);
    ~ActionInitialization() override = default;

    void BuildForMaster() const override;
    void Build() const override;

private:
    const DetectorConstruction* fDetector;
    const PhysicsList* fPhysics;
};

} // namespace orci

#endif // ORCI_ACTION_INITIALIZATION_HH
