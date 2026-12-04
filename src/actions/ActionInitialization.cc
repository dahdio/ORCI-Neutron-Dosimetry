#include "actions/ActionInitialization.hh"
#include "actions/RunAction.hh"
#include "actions/SteppingAction.hh"
#include "geometry/DetectorConstruction.hh"
#include "physics/PhysicsList.hh"
#include "source/PrimaryGeneratorAction.hh"

namespace orci {

ActionInitialization::ActionInitialization(const DetectorConstruction* detector,
                                           const PhysicsList* physics)
    : fDetector(detector), fPhysics(physics) {}

void ActionInitialization::BuildForMaster() const {
    SetUserAction(new RunAction(fDetector, fPhysics));
}

void ActionInitialization::Build() const {
    SetUserAction(new PrimaryGeneratorAction(fDetector));
    auto* runAction = new RunAction(fDetector, fPhysics);
    SetUserAction(runAction);
    SetUserAction(new SteppingAction(fDetector, runAction));
}

} // namespace orci
