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

// An idea with links to its own subject is solid ground. One on its own is an islet.
export function firmness(nodes, id) {
  const own = subjectOf(nodes.get(id));
  const kin = [...nodes.get(id).edges.keys()].filter((k) => subjectOf(nodes.get(k)) === own);
  return Math.min(1, 0.42 + 0.22 * kin.length);
}

// The name a land goes by in an address, such as ?land=machine-learning.
export const landKey = ({ name }) => name.toLowerCase().replace(/[^a-z]+/g, '-');

// The same colors as parts from 0 to 1, a little deepened, for painting the ground.
export const GROUND = SUBJECTS.map(({ color }) =>
  [1, 3, 5].map((i) => (parseInt(color.slice(i, i + 2), 16) / 255) ** 1.15),
);

// The subject most of a course's ideas are in.
export function mainSubject(offering, nodes) {
  const count = SUBJECTS.map(() => 0);
  for (const id of offering.members) count[subjectOf(nodes.get(id))]++;
  return count.indexOf(Math.max(...count));
}
