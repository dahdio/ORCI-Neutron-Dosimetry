#ifndef ORCI_RUN_ACTION_HH
#define ORCI_RUN_ACTION_HH

#include "G4UserRunAction.hh"
#include "G4Accumulable.hh"
#include "scoring/RoomScorer.hh"
#include "globals.hh"
#include <memory>

class G4Run;
class G4GenericMessenger;

namespace orci {

class DetectorConstruction;
class PhysicsList;

enum class HeadComponentId : G4int {
    TargetW           = 0,
    TargetCu          = 1,
    PrimaryCollimator = 2,
    FlatteningFilter  = 3,
    SecondaryJaws     = 4,
    HeadShielding     = 5,
    Other             = 6
};

class RunAction : public G4UserRunAction {
public:
    RunAction(const DetectorConstruction* detector, const PhysicsList* physics);
    ~RunAction() override;

    void BeginOfRunAction(const G4Run* run) override;
    void EndOfRunAction(const G4Run* run) override;

    // Stage A (head) recorders
    void RecordPhotoneutronBirth(HeadComponentId comp, G4double weight);
    void RecordHeadCapture(G4double weight);
    void RecordLeakageNeutron(G4double weight);
    void AddIsoVoxelEdep(G4double edepWeighted);

    // Stage B (room) scorer access
    RoomScorer& GetRoomScorer() { return fRoomScorer; }

    // Macro setters
    void SetOutputPrefix(const G4String& prefix) { sOutputPrefix = prefix; }
    void SetOutputFormat(const G4String& fmt) { sOutputFormat = fmt; }
    void SetPhaseSpacePrefix(const G4String& prefix) { sPhaseSpacePrefix = prefix; }
    void SetGantryAngleDeg(G4double angleDeg) { sGantryAngleDeg = angleDeg; }

    static G4double GetGantryAngleDeg() { return sGantryAngleDeg; }
    static const G4String& GetPhaseSpacePrefix() { return sPhaseSpacePrefix; }
    static void SetBaseDir(const G4String& dir) { sBaseDir = dir; }
    static G4String ResolvePath(const G4String& path);

private:
    void DefineCommands();
    void WriteSummaryJson(G4int nEvents) const;

    const DetectorConstruction* fDetector;
    const PhysicsList* fPhysics;

    static G4String sBaseDir;
    static G4String sOutputPrefix;
    static G4String sOutputFormat;
    static G4String sPhaseSpacePrefix;
    static G4double sGantryAngleDeg;

    // Stage A accumulables
    G4Accumulable<G4double> fBornWeightTotal{0.0};
    G4Accumulable<G4int>    fBornRawTotal{0};
    G4Accumulable<G4double> fBornTargetW{0.0};
    G4Accumulable<G4double> fBornTargetCu{0.0};
    G4Accumulable<G4double> fBornPrimaryCol{0.0};
    G4Accumulable<G4double> fBornFlatFilter{0.0};
    G4Accumulable<G4double> fBornJaws{0.0};
    G4Accumulable<G4double> fBornShielding{0.0};
    G4Accumulable<G4double> fBornOther{0.0};

    G4Accumulable<G4double> fHeadCaptureWeight{0.0};
    G4Accumulable<G4double> fLeakWeightTotal{0.0};
    G4Accumulable<G4int>    fLeakRawTotal{0};
    G4Accumulable<G4double> fIsoEdepWeighted{0.0};

    // Stage B thread-local & shared master room scorers
    RoomScorer fRoomScorer;
    static RoomScorer sMasterRoomScorer;

    std::unique_ptr<G4GenericMessenger> fOutputMessenger;
    std::unique_ptr<G4GenericMessenger> fSourceMessenger;
};

} // namespace orci

#endif // ORCI_RUN_ACTION_HH
