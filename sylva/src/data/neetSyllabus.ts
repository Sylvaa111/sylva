import { SyllabusChapter } from '../types';

function ch(
  id: string,
  subject: 'Physics' | 'Chemistry' | 'Biology',
  grade: 'Class 11' | 'Class 12',
  unit: string,
  title: string,
  preset?: Partial<Pick<SyllabusChapter, 'chapterDone' | 'dpp' | 'moduleDone' | 'rev1' | 'rev2' | 'extraPractice'>>
): SyllabusChapter {
  return {
    id,
    subject,
    grade,
    unit,
    title,
    chapterDone: preset?.chapterDone ?? false,
    dpp: preset?.dpp ?? false,
    moduleDone: preset?.moduleDone ?? false,
    rev1: preset?.rev1 ?? false,
    rev2: preset?.rev2 ?? false,
    extraPractice: preset?.extraPractice ?? false,
    notes: '',
  };
}

export function getDefaultNeetSyllabus(): SyllabusChapter[] {
  return [
    // PHYSICS — Class 11
    ch('phy-11-01', 'Physics', 'Class 11', 'Units & Mechanics', 'Units and Measurements', { chapterDone: true, dpp: true, moduleDone: true, rev1: true }),
    ch('phy-11-02', 'Physics', 'Class 11', 'Units & Mechanics', 'Motion in a Straight Line', { chapterDone: true, dpp: true, moduleDone: true }),
    ch('phy-11-03', 'Physics', 'Class 11', 'Units & Mechanics', 'Motion in a Plane', { chapterDone: true, dpp: true }),
    ch('phy-11-04', 'Physics', 'Class 11', 'Units & Mechanics', 'Laws of Motion', { chapterDone: true }),
    ch('phy-11-05', 'Physics', 'Class 11', 'Units & Mechanics', 'Work, Energy and Power'),
    ch('phy-11-06', 'Physics', 'Class 11', 'Units & Mechanics', 'System of Particles and Rotational Motion'),
    ch('phy-11-07', 'Physics', 'Class 11', 'Units & Mechanics', 'Gravitation'),
    ch('phy-11-08', 'Physics', 'Class 11', 'Properties of Matter', 'Mechanical Properties of Solids'),
    ch('phy-11-09', 'Physics', 'Class 11', 'Properties of Matter', 'Mechanical Properties of Fluids'),
    ch('phy-11-10', 'Physics', 'Class 11', 'Thermodynamics', 'Thermal Properties of Matter'),
    ch('phy-11-11', 'Physics', 'Class 11', 'Thermodynamics', 'Thermodynamics'),
    ch('phy-11-12', 'Physics', 'Class 11', 'Thermodynamics', 'Kinetic Theory'),
    ch('phy-11-13', 'Physics', 'Class 11', 'Waves & SHM', 'Oscillations'),
    ch('phy-11-14', 'Physics', 'Class 11', 'Waves & SHM', 'Waves'),

    // PHYSICS — Class 12
    ch('phy-12-01', 'Physics', 'Class 12', 'Electrostatics & Current', 'Electric Charges and Fields'),
    ch('phy-12-02', 'Physics', 'Class 12', 'Electrostatics & Current', 'Electrostatic Potential and Capacitance'),
    ch('phy-12-03', 'Physics', 'Class 12', 'Electrostatics & Current', 'Current Electricity'),
    ch('phy-12-04', 'Physics', 'Class 12', 'Magnetism & EM', 'Moving Charges and Magnetism'),
    ch('phy-12-05', 'Physics', 'Class 12', 'Magnetism & EM', 'Magnetism and Matter'),
    ch('phy-12-06', 'Physics', 'Class 12', 'Magnetism & EM', 'Electromagnetic Induction'),
    ch('phy-12-07', 'Physics', 'Class 12', 'Magnetism & EM', 'Alternating Current'),
    ch('phy-12-08', 'Physics', 'Class 12', 'Magnetism & EM', 'Electromagnetic Waves'),
    ch('phy-12-09', 'Physics', 'Class 12', 'Optics', 'Ray Optics and Optical Instruments'),
    ch('phy-12-10', 'Physics', 'Class 12', 'Optics', 'Wave Optics'),
    ch('phy-12-11', 'Physics', 'Class 12', 'Modern Physics', 'Dual Nature of Radiation and Matter'),
    ch('phy-12-12', 'Physics', 'Class 12', 'Modern Physics', 'Atoms'),
    ch('phy-12-13', 'Physics', 'Class 12', 'Modern Physics', 'Nuclei'),
    ch('phy-12-14', 'Physics', 'Class 12', 'Modern Physics', 'Semiconductor Electronics'),

    // CHEMISTRY — Class 11
    ch('chem-11-01', 'Chemistry', 'Class 11', 'Physical Chemistry', 'Some Basic Concepts of Chemistry', { chapterDone: true, dpp: true, moduleDone: true, rev1: true, rev2: true }),
    ch('chem-11-02', 'Chemistry', 'Class 11', 'Physical Chemistry', 'Structure of Atom', { chapterDone: true, dpp: true, moduleDone: true }),
    ch('chem-11-03', 'Chemistry', 'Class 11', 'Inorganic Chemistry', 'Classification of Elements & Periodicity', { chapterDone: true, dpp: true }),
    ch('chem-11-04', 'Chemistry', 'Class 11', 'Inorganic Chemistry', 'Chemical Bonding and Molecular Structure'),
    ch('chem-11-05', 'Chemistry', 'Class 11', 'Physical Chemistry', 'Thermodynamics'),
    ch('chem-11-06', 'Chemistry', 'Class 11', 'Physical Chemistry', 'Equilibrium'),
    ch('chem-11-07', 'Chemistry', 'Class 11', 'Physical Chemistry', 'Redox Reactions'),
    ch('chem-11-08', 'Chemistry', 'Class 11', 'Organic Chemistry', 'Organic Chemistry: Basic Principles & Techniques'),
    ch('chem-11-09', 'Chemistry', 'Class 11', 'Organic Chemistry', 'Hydrocarbons'),

    // CHEMISTRY — Class 12
    ch('chem-12-01', 'Chemistry', 'Class 12', 'Physical Chemistry', 'Solutions'),
    ch('chem-12-02', 'Chemistry', 'Class 12', 'Physical Chemistry', 'Electrochemistry'),
    ch('chem-12-03', 'Chemistry', 'Class 12', 'Physical Chemistry', 'Chemical Kinetics'),
    ch('chem-12-04', 'Chemistry', 'Class 12', 'Inorganic Chemistry', 'd- and f-Block Elements'),
    ch('chem-12-05', 'Chemistry', 'Class 12', 'Inorganic Chemistry', 'Coordination Compounds'),
    ch('chem-12-06', 'Chemistry', 'Class 12', 'Inorganic Chemistry', 'p-Block Elements (Selected NEET Topics)'),
    ch('chem-12-07', 'Chemistry', 'Class 12', 'Organic Chemistry', 'Haloalkanes and Haloarenes'),
    ch('chem-12-08', 'Chemistry', 'Class 12', 'Organic Chemistry', 'Alcohols, Phenols and Ethers'),
    ch('chem-12-09', 'Chemistry', 'Class 12', 'Organic Chemistry', 'Aldehydes, Ketones and Carboxylic Acids'),
    ch('chem-12-10', 'Chemistry', 'Class 12', 'Organic Chemistry', 'Amines'),
    ch('chem-12-11', 'Chemistry', 'Class 12', 'Organic Chemistry', 'Biomolecules'),
    ch('chem-12-12', 'Chemistry', 'Class 12', 'Practical Chemistry', 'Principles Related to Practical Chemistry'),
  ];
}

export function getChapterPercent(chapter: SyllabusChapter): number {
  const checks = [
    chapter.chapterDone,
    chapter.dpp,
    chapter.moduleDone,
    chapter.rev1,
    chapter.rev2,
    chapter.extraPractice,
  ];
  const done = checks.filter(Boolean).length;
  return Math.round((done / checks.length) * 100);
}
