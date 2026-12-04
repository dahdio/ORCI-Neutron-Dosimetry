#ifndef ORCI_STEPPING_ACTION_HH
#define ORCI_STEPPING_ACTION_HH

#include "G4UserSteppingAction.hh"
#include "actions/RunAction.hh"
#include "globals.hh"

class G4Step;

namespace orci {

class DetectorConstruction;

class SteppingAction : public G4UserSteppingAction {
public:
    SteppingAction(const DetectorConstruction* detector, RunAction* runAction);
    ~SteppingAction() override = default;

    void UserSteppingAction(const G4Step* step) override;

private:
    static HeadComponentId ClassifyVolume(const G4String& volumeName);

    const DetectorConstruction* fDetector;
    RunAction* fRunAction;
};

} // namespace orci

#endif // ORCI_STEPPING_ACTION_HH
