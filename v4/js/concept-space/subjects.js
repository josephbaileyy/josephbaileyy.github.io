// The record's 47 subject labels, gathered into eight that can be told apart by color.
export const SUBJECTS = [
  {
    name: 'Probability',
    color: '#639efa',
    of: 'measure_theoretic_probability probability statistics information_theory',
  },
  {
    name: 'Analysis',
    color: '#b0f0f0',
    of: 'complex_analysis real_analysis analysis calculus differential_equations harmonic_analysis partial_differential_equations topology set_theory',
  },
  {
    name: 'Algebra',
    color: '#90c272',
    of: 'ring_theory group_theory linear_algebra representation_theory module_theory',
  },
  {
    name: 'Quantum',
    color: '#e0a8dc',
    of: 'quantum_mechanics quantum_field_theory scattering_theory perturbation_theory quantum_information particle_physics',
  },
  {
    name: 'Physics',
    color: '#7c5be5',
    of: 'mechanics thermodynamics classical_field_theory electromagnetism relativity optics experimental_physics astronomy',
  },
  {
    name: 'Machine\nlearning',
    color: '#159a88',
    of: 'machine_learning ai_systems decision_theory',
  },
  {
    name: 'Computing',
    color: '#e35a36',
    of: 'programming systems computation cryptography distributed_systems',
  },
  {
    name: 'Arts &\nsociety',
    color: '#f7df74',
    of: 'political_thought writing music economics languages athletics',
  },
];
// A label that isn't listed yet joins the last group.
const OTHER = SUBJECTS.length - 1;
const lookup = new Map(SUBJECTS.flatMap((s, i) => s.of.split(' ').map((d) => [d, i])));
export const subjectOf = (n) => lookup.get(n.domain.toLowerCase()) ?? OTHER;
