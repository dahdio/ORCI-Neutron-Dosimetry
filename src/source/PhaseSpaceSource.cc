#include "source/PhaseSpaceSource.hh"

#include "G4SystemOfUnits.hh"
#include "Randomize.hh"

#include <cmath>
#include <filesystem>
#include <fstream>
#include <regex>
#include <sstream>

namespace fs = std::filesystem;

namespace orci {

PhaseSpaceSource* PhaseSpaceSource::Instance() {
    static PhaseSpaceSource instance;
    return &instance;
}

void PhaseSpaceSource::Clear() {
    fLoadedPrefix.clear();
    fParticles.clear();
    fTotalWeight = 0.0;
    fSumWeight2 = 0.0;
    fStageAPrimaryElectrons = 1;
    fStageAIsoDoseGyPerE = 0.0;
}

G4double PhaseSpaceSource::SourceRelUnc() const {
    if (fTotalWeight <= 0.0) return 0.0;
    return std::sqrt(fSumWeight2) / fTotalWeight;
}

G4bool PhaseSpaceSource::LoadFromPrefix(const G4String& stageAPrefix) {
    Clear();
    fLoadedPrefix = stageAPrefix;

    fs::path prefixPath(stageAPrefix.c_str());
    fs::path dir = prefixPath.has_parent_path() ? prefixPath.parent_path() : fs::path(".");
    std::string stem = prefixPath.filename().string();

    // 1. Read Stage A summary JSON for exact primary electron count & Gy/e- normalization
    fs::path summaryPath = fs::path(std::string(stageAPrefix.c_str()) + "_summary.json");
    if (fs::exists(summaryPath)) {
        std::ifstream sf(summaryPath);
        std::string content((std::istreambuf_iterator<char>(sf)), std::istreambuf_iterator<char>());
        std::smatch m;
        if (std::regex_search(content, m, std::regex("\"n_primary_electrons\"\\s*:\\s*([0-9]+)"))) {
            fStageAPrimaryElectrons = std::stoi(m[1].str());
        }
        if (std::regex_search(content, m, std::regex("\"iso_photon_dose_Gy_per_e\"\\s*:\\s*([0-9.eE+-]+)"))) {
            fStageAIsoDoseGyPerE = std::stod(m[1].str());
        }
    } else {
        G4cerr << "[ORCI-PhaseSpace] WARNING: Summary JSON not found: " << summaryPath.string() << G4endl;
    }

    // 2. Collect all matching leakage CSV files (<stem>_nt_leakage_neutrons*.csv)
    std::string matchStart = stem + "_nt_leakage_neutrons";
    std::vector<fs::path> csvFiles;
    if (fs::exists(dir) && fs::is_directory(dir)) {
        for (const auto& entry : fs::directory_iterator(dir)) {
            if (!entry.is_regular_file()) continue;
            const std::string fname = entry.path().filename().string();
            if (fname.rfind(matchStart, 0) == 0 && entry.path().extension() == ".csv") {
                csvFiles.push_back(entry.path());
            }
        }
    }

    for (const auto& fpath : csvFiles) {
        std::ifstream fin(fpath);
        std::string line;
        while (std::getline(fin, line)) {
            if (line.empty() || line[0] == '#') continue;
            std::stringstream ss(line);
            std::string tok;
            std::vector<double> vals;
            while (std::getline(ss, tok, ',')) {
                vals.push_back(std::stod(tok));
            }
            // Columns: event_id, x_cm, y_cm, z_cm, dir_x, dir_y, dir_z, E_kin_MeV, weight
            if (vals.size() >= 9 && vals[7] > 0.0 && vals[8] > 0.0) {
                PhaseSpaceParticle p;
                p.x_cm     = vals[1];
                p.y_cm     = vals[2];
                p.z_cm     = vals[3];
                p.dir_x    = vals[4];
                p.dir_y    = vals[5];
                p.dir_z    = vals[6];
                p.ekin_MeV = vals[7];
                p.weight   = vals[8];
                fTotalWeight += p.weight;
                fSumWeight2  += p.weight * p.weight;
                fParticles.push_back(p);
            }
        }
    }

    if (fParticles.empty()) {
        G4cerr << "[ORCI-PhaseSpace] ERROR: No leakage neutrons loaded from prefix: "
               << stageAPrefix << G4endl;
        return false;
    }

    G4cout << "[ORCI-PhaseSpace] Loaded " << fParticles.size() << " leakage neutrons from "
           << csvFiles.size() << " file(s) (" << stageAPrefix << ")\n"
           << "  Total leaked weight = " << fTotalWeight
           << " | Stage A N_e = " << fStageAPrimaryElectrons
           << " | Iso Dose = " << fStageAIsoDoseGyPerE << " Gy/e-" << G4endl;
    return true;
}

const PhaseSpaceParticle& PhaseSpaceSource::SampleParticle(G4double& outScaledWeight,
                                                           G4int nStageBEvents) const {
    const std::size_t idx = static_cast<std::size_t>(G4UniformRand() * fParticles.size());
    const auto& p = fParticles[idx < fParticles.size() ? idx : fParticles.size() - 1];

    // Weight conservation:
    // Each Stage B event draws one record uniformly (probability 1 / N_phsp).
    // Expected weight sum over N_stageB events = N_stageB * (1/N_phsp) * sum(w_i * scale)
    // Setting scale = N_phsp / (N_stageB * N_stageA_e) ensures every Stage B sum directly
    // equals the physical quantity per Stage A primary electron!
    const G4double scale = static_cast<G4double>(fParticles.size())
                         / (static_cast<G4double>(nStageBEvents) * static_cast<G4double>(fStageAPrimaryElectrons));
    outScaledWeight = p.weight * scale;
    return p;
}

void PhaseSpaceSource::ApplyGantryRotation(G4ThreeVector& pos,
                                           G4ThreeVector& dir,
                                           G4double gantryAngleDeg) {
    if (std::abs(gantryAngleDeg) < 1e-9) return;
    // Rotate around Y (couch axis) so gantry=0 deg is overhead (+z -> -z),
    // gantry=90 deg places head at +x pointing -x (toward the ORCI maze!)
    const G4double rad = gantryAngleDeg * deg;
    pos.rotateY(rad);
    dir.rotateY(rad);
    dir = dir.unit();
}

} // namespace orci
