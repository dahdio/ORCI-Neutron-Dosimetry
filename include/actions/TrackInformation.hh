#ifndef ORCI_TRACK_INFORMATION_HH
#define ORCI_TRACK_INFORMATION_HH

#include "G4VUserTrackInformation.hh"
#include "globals.hh"

namespace orci {

// Tracks whether a neutron entering Stage B from the LINAC head has scattered
// in the concrete walls, floor, ceiling, door, couch, or patient phantom.
class TrackInformation : public G4VUserTrackInformation {
public:
    TrackInformation() = default;
    ~TrackInformation() override = default;

    void SetScatteredInRoom(G4bool val) { fScatteredInRoom = val; }
    G4bool HasScatteredInRoom() const { return fScatteredInRoom; }

private:
    G4bool fScatteredInRoom = false;
};

} // namespace orci

#endif // ORCI_TRACK_INFORMATION_HH
