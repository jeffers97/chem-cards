"""Draws the molecule cards and five equipment icons as pixel art.

Atom positions come from RDKit, so every molecule has the right atoms and bonds.
Run: pip install rdkit pillow && python scripts/art.py
"""
from pathlib import Path
from PIL import Image, ImageDraw
from rdkit import Chem
from rdkit.Chem import AllChem, rdMolDescriptors

OUT = Path(__file__).parent.parent / "public/art"
PAPER, GRID, INK = "#eee3cd", "#ddcfb2", "#33333a"
ATOM = {"C": ("#c8975c", "#e3bd86"), "H": ("#a9c4cf", "#d6e6ec"), "O": ("#d9682a", "#f29a5e")}
R = {"C": 5, "O": 5, "H": 3}
FONT = {"C": ["111", "100", "100", "100", "111"], "H": ["101", "101", "111", "101", "101"], "O": ["111", "101", "101", "101", "111"]}


def paper(w, h):
    im = Image.new("RGB", (w, h), PAPER)
    d = ImageDraw.Draw(im)
    for x in range(0, w, 8):
        d.line([(x, 0), (x, h)], GRID)
    for y in range(0, h, 8):
        d.line([(0, y), (w, y)], GRID)
    return im, d


def save(im, name, k=5):
    im.resize((im.width * k, im.height * k), Image.NEAREST).save(OUT / f"{name}.webp", lossless=True)


def molecule(name, smiles, w=72, h=60, hide_ch=False):
    m = Chem.AddHs(Chem.MolFromSmiles(smiles))
    if hide_ch:  # keep only the hydrogens on oxygen
        e = Chem.RWMol(m)
        for i in sorted((a.GetIdx() for a in m.GetAtoms() if a.GetSymbol() == "H" and a.GetNeighbors()[0].GetSymbol() == "C"), reverse=True):
            e.RemoveAtom(i)
        m = e.GetMol()
        Chem.SanitizeMol(m, Chem.SANITIZE_ALL ^ Chem.SANITIZE_PROPERTIES)
    AllChem.Compute2DCoords(m)
    c = m.GetConformer()
    pts = [(c.GetAtomPosition(i).x, -c.GetAtomPosition(i).y) for i in range(m.GetNumAtoms())]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    k = min((w - 11) / max(1e-6, max(xs) - min(xs)), (h - 9) / max(1e-6, max(ys) - min(ys)), 17)
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    px = [(round(w / 2 + (x - cx) * k), round(h / 2 + (y - cy) * k)) for x, y in pts]
    im, d = paper(w, h)
    for b in m.GetBonds():
        a, z = px[b.GetBeginAtomIdx()], px[b.GetEndAtomIdx()]
        if b.GetBondTypeAsDouble() == 2:
            dx, dy = z[0] - a[0], z[1] - a[1]
            n = max(1, (dx * dx + dy * dy) ** 0.5)
            ox, oy = round(-dy / n * 2), round(dx / n * 2)
            for s in (1, -1):
                d.line([(a[0] + ox * s, a[1] + oy * s), (z[0] + ox * s, z[1] + oy * s)], INK, 1)
        else:
            d.line([a, z], INK, 2)
    for atom, (x, y) in sorted(zip(m.GetAtoms(), px), key=lambda t: t[0].GetSymbol() != "H"):
        s = atom.GetSymbol()
        r = R[s] - (1 if hide_ch and s != "H" else 0)
        d.ellipse([x - r, y - r, x + r, y + r], ATOM[s][0], INK)
        d.ellipse([x - r + 1, y - r + 1, x + r - 3, y + r - 3], ATOM[s][1])
        if s != "H":
            for j, row in enumerate(FONT[s]):
                for i, on in enumerate(row):
                    if on == "1":
                        im.putpixel((x - 1 + i, y - 2 + j), (51, 51, 58))
    save(im, name)
    return rdMolDescriptors.CalcMolFormula(Chem.AddHs(Chem.MolFromSmiles(smiles)))


def equipment():
    im, d = paper(40, 40)  # scanning electron microscope
    d.rectangle([5, 33, 34, 36], "#566173", INK); d.rectangle([9, 24, 21, 33], "#8b98ab", INK)
    d.rectangle([11, 9, 19, 24], "#c3ccd8", INK); d.rectangle([12, 4, 18, 9], "#566173", INK)
    d.line([(11, 14), (19, 14)], INK); d.line([(11, 19), (19, 19)], INK)
    d.rectangle([24, 17, 36, 28], "#2b3442", INK); d.rectangle([26, 19, 34, 26], "#5fd3c4")
    for x, y in ((28, 22), (31, 20), (32, 24)): d.rectangle([x, y, x + 1, y + 1], "#1d5a55")
    save(im, "sem")

    im, d = paper(40, 40)  # EDS spectrum
    d.rectangle([4, 7, 35, 30], "#2b3442", INK); d.rectangle([16, 30, 23, 34], "#566173", INK); d.rectangle([11, 34, 28, 36], "#8b98ab", INK)
    for x, t, c in ((8, 20, "#f2a65a"), (13, 12, "#f2a65a"), (18, 23, "#5fd3c4"), (23, 16, "#5fd3c4"), (29, 21, "#e4607a")): d.rectangle([x, t, x + 2, 27], c)
    d.line([(6, 28), (33, 28)], "#c3ccd8")
    save(im, "eds")

    im, d = paper(40, 40)  # fume hood
    d.rectangle([14, 2, 25, 8], "#8b98ab", INK); d.rectangle([5, 8, 34, 36], "#c3ccd8", INK)
    d.rectangle([8, 12, 31, 29], "#2f5d50", INK); d.rectangle([8, 12, 31, 17], "#a9d6df", INK)
    d.polygon([(18, 21), (21, 21), (24, 28), (15, 28)], "#5bb8e8", INK)
    for x, y in ((19, 18), (17, 14), (21, 10)): d.rectangle([x, y, x + 1, y + 1], "#eef6f2")
    d.rectangle([11, 32, 13, 33], "#e4607a"); d.rectangle([16, 32, 18, 33], "#7bc96f")
    save(im, "fume-hood")

    im, d = paper(40, 40)  # mass spectrometer: beam bent through a magnet
    d.arc([5, 10, 33, 38], 180, 360, INK, 7); d.arc([6, 11, 32, 37], 180, 360, "#c0504d", 5)
    d.rectangle([4, 24, 13, 34], "#8b98ab", INK); d.rectangle([25, 24, 34, 34], "#2b3442", INK)
    for x, t in ((27, 30), (29, 27), (31, 29)): d.line([(x, t), (x, 32)], "#5fd3c4")
    d.rectangle([7, 28, 10, 31], "#ffd34d")
    save(im, "mass-spec")

    im, d = paper(40, 40)  # Bunsen burner
    d.polygon([(20, 3), (26, 13), (23, 18), (17, 18), (14, 13)], "#f2a03d", INK); d.polygon([(20, 9), (23, 14), (21, 18), (19, 18), (17, 14)], "#5bb8e8")
    d.rectangle([18, 19, 22, 32], "#8b98ab", INK); d.rectangle([16, 25, 24, 28], "#c3ccd8", INK)
    d.polygon([(13, 36), (16, 32), (24, 32), (27, 36)], "#566173", INK); d.line([(24, 30), (33, 30)], INK, 2)
    save(im, "bunsen")


if __name__ == "__main__":
    want = {"methane": ("C", "CH4"), "ethane": ("CC", "C2H6"), "propene": ("CC=C", "C3H6"), "butanol": ("CCCCO", "C4H10O"), "glucose": ("OCC1OC(O)C(O)C(O)C1O", "C6H12O6")}
    for name, (smiles, formula) in want.items():
        assert molecule(name, smiles, hide_ch=name == "glucose") == formula
    equipment()
