#include "geometry/Materials.hh"

#include "G4Element.hh"
#include "G4NistManager.hh"
#include "G4SystemOfUnits.hh"

namespace orci {

Materials* Materials::Instance() {
    static Materials instance;
    return &instance;
}

Materials::Materials() {
    BuildCustomMaterials();
}

void Materials::BuildCustomMaterials() {
    auto* nist = G4NistManager::Instance();

    // Standard elements for custom materials
    auto* elO  = nist->FindOrBuildElement("O");
    auto* elC  = nist->FindOrBuildElement("C");
    auto* elN  = nist->FindOrBuildElement("N");
    auto* elP  = nist->FindOrBuildElement("P");
    auto* elS  = nist->FindOrBuildElement("S");
    auto* elCl = nist->FindOrBuildElement("Cl");
    auto* elB  = nist->FindOrBuildElement("B");
    auto* elNa = nist->FindOrBuildElement("Na");
    auto* elMg = nist->FindOrBuildElement("Mg");
    auto* elAl = nist->FindOrBuildElement("Al");
    auto* elSi = nist->FindOrBuildElement("Si");
    auto* elK  = nist->FindOrBuildElement("K");
    auto* elCa = nist->FindOrBuildElement("Ca");
    auto* elFe = nist->FindOrBuildElement("Fe");

    // Thermal-scattering hydrogen elements recognized by G4ThermalNeutrons / G4NDL S(alpha,beta)
    auto* elH_Water = new G4Element("TS_H_of_Water", "H_WATER", 1., 1.00794 * g / mole);
    auto* elH_Poly  = new G4Element("TS_H_of_Polyethylene", "H_POLY", 1., 1.00794 * g / mole);

    // 1. Liquid water with S(alpha,beta) thermal scattering (for calibration phantom)
    fWaterTS = new G4Material("ORCI_Water_TS", 1.000 * g / cm3, 2, kStateLiquid, 293.15 * kelvin);
    fWaterTS->AddElement(elH_Water, 2);
    fWaterTS->AddElement(elO, 1);

    // 2. Ordinary Portland Concrete (rho = 2.35 g/cm3, 1.0 wt% bound-water hydrogen with S(alpha,beta))
    //    Based on NCRP Report No. 151 / IAEA SRS-47 baseline pending ORCI concrete assay
    fConcreteTS = new G4Material("ORCI_Concrete_TS", 2.350 * g / cm3, 10, kStateSolid, 293.15 * kelvin);
    fConcreteTS->AddElement(elH_Water, 0.0100);
    fConcreteTS->AddElement(elC,       0.0010);
    fConcreteTS->AddElement(elO,       0.5291);
    fConcreteTS->AddElement(elNa,      0.0160);
    fConcreteTS->AddElement(elMg,      0.0020);
    fConcreteTS->AddElement(elAl,      0.0339);
    fConcreteTS->AddElement(elSi,      0.3370);
    fConcreteTS->AddElement(elK,       0.0130);
    fConcreteTS->AddElement(elCa,      0.0440);
    fConcreteTS->AddElement(elFe,      0.0140);

    // 3. 5 wt% Borated Polyethylene with S(alpha,beta) thermal scattering (for high-energy maze door)
    fBoratedPETS = new G4Material("ORCI_BoratedPE_TS", 0.960 * g / cm3, 3, kStateSolid, 293.15 * kelvin);
    fBoratedPETS->AddElement(elB,      0.0500);
    fBoratedPETS->AddElement(elH_Poly, 0.1365);
    fBoratedPETS->AddElement(elC,      0.8135);

    // 4. ICRP 110 / ICRU 44 Adult Soft Tissue (rho = 1.04 g/cm3, S(alpha,beta) bound water H)
    fSoftTissueTS = new G4Material("ORCI_SoftTissue_TS", 1.040 * g / cm3, 9, kStateSolid, 310.15 * kelvin);
    fSoftTissueTS->AddElement(elH_Water, 0.1050);
    fSoftTissueTS->AddElement(elC,       0.2560);
    fSoftTissueTS->AddElement(elN,       0.0270);
    fSoftTissueTS->AddElement(elO,       0.6020);
    fSoftTissueTS->AddElement(elNa,      0.0010);
    fSoftTissueTS->AddElement(elP,       0.0020);
    fSoftTissueTS->AddElement(elS,       0.0030);
    fSoftTissueTS->AddElement(elCl,      0.0020);
    fSoftTissueTS->AddElement(elK,       0.0020);

    // 5. ICRP 110 / ICRU 44 Inflated Lung Tissue (rho = 0.26 g/cm3, S(alpha,beta) bound H)
    fLungTS = new G4Material("ORCI_Lung_TS", 0.260 * g / cm3, 9, kStateSolid, 310.15 * kelvin);
    fLungTS->AddElement(elH_Water, 0.1030);
    fLungTS->AddElement(elC,       0.1050);
    fLungTS->AddElement(elN,       0.0310);
    fLungTS->AddElement(elO,       0.7490);
    fLungTS->AddElement(elNa,      0.0020);
    fLungTS->AddElement(elP,       0.0020);
    fLungTS->AddElement(elS,       0.0030);
    fLungTS->AddElement(elCl,      0.0030);
    fLungTS->AddElement(elK,       0.0020);

    // 6. ICRP 110 / ICRU 44 Cortical Bone (rho = 1.92 g/cm3, S(alpha,beta) bound H)
    fBoneTS = new G4Material("ORCI_Bone_TS", 1.920 * g / cm3, 9, kStateSolid, 310.15 * kelvin);
    fBoneTS->AddElement(elH_Water, 0.0340);
    fBoneTS->AddElement(elC,       0.1550);
    fBoneTS->AddElement(elN,       0.0420);
    fBoneTS->AddElement(elO,       0.4350);
    fBoneTS->AddElement(elNa,      0.0010);
    fBoneTS->AddElement(elMg,      0.0020);
    fBoneTS->AddElement(elP,       0.1030);
    fBoneTS->AddElement(elS,       0.0030);
    fBoneTS->AddElement(elCa,      0.2250);
}

G4Material* Materials::GetMaterial(const G4String& name) {
    if (name == "ORCI_Water_TS")      return fWaterTS;
    if (name == "ORCI_Concrete_TS")   return fConcreteTS;
    if (name == "ORCI_BoratedPE_TS")  return fBoratedPETS;
    if (name == "ORCI_SoftTissue_TS") return fSoftTissueTS;
    if (name == "ORCI_Lung_TS")       return fLungTS;
    if (name == "ORCI_Bone_TS")       return fBoneTS;
    return G4NistManager::Instance()->FindOrBuildMaterial(name);
}

G4Material* Materials::WaterTS() { return fWaterTS; }

G4Material* Materials::ConcreteTS(G4double hydrogenMassFraction) {
    if (std::abs(hydrogenMassFraction - 0.010) < 1e-6) {
        return fConcreteTS;
    }
    const G4String matName = "ORCI_Concrete_TS_H" + std::to_string(static_cast<int>(hydrogenMassFraction * 1000.0 + 0.5));
    if (auto* existing = G4Material::GetMaterial(matName, false)) {
        return existing;
    }

    auto* nist = G4NistManager::Instance();
    auto* elH_Water = G4Element::GetElement("TS_H_of_Water", false);
    if (!elH_Water) {
        elH_Water = new G4Element("TS_H_of_Water", "H_WATER", 1., 1.00794 * g / mole);
    }

    // Scale remaining Portland concrete elements proportionally to preserve sum = 1.0
    const G4double scale = (1.0 - hydrogenMassFraction) / (1.0 - 0.0100);
    auto* mat = new G4Material(matName, 2.350 * g / cm3, 10, kStateSolid, 293.15 * kelvin);
    mat->AddElement(elH_Water,                    hydrogenMassFraction);
    mat->AddElement(nist->FindOrBuildElement("C"),  0.0010 * scale);
    mat->AddElement(nist->FindOrBuildElement("O"),  0.5291 * scale);
    mat->AddElement(nist->FindOrBuildElement("Na"), 0.0160 * scale);
    mat->AddElement(nist->FindOrBuildElement("Mg"), 0.0020 * scale);
    mat->AddElement(nist->FindOrBuildElement("Al"), 0.0339 * scale);
    mat->AddElement(nist->FindOrBuildElement("Si"), 0.3370 * scale);
    mat->AddElement(nist->FindOrBuildElement("K"),  0.0130 * scale);
    mat->AddElement(nist->FindOrBuildElement("Ca"), 0.0440 * scale);
    mat->AddElement(nist->FindOrBuildElement("Fe"), 0.0140 * scale);
    return mat;
}

G4Material* Materials::BoratedPolyethyleneTS() { return fBoratedPETS; }
G4Material* Materials::SoftTissueTS()          { return fSoftTissueTS; }
G4Material* Materials::LungTS()                { return fLungTS; }
G4Material* Materials::BoneTS()                { return fBoneTS; }

} // namespace orci
