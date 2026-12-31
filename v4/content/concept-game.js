// Pairs for the path game that the record itself can't supply. Written for the
// game and kept apart from the learning record: nothing here is a reviewed link.
// A pair drops out by itself once the record connects it (see pairs.js).

// Real connections the map doesn't have yet.
export const newLinks = [
  [
    'softmax',
    'canonical_partition',
    'Softmax is the Boltzmann distribution. Both divide exponentials by their sum, with each score standing in for −E/kT.',
  ],
  [
    'eigenvalue',
    'quantum_hamiltonian',
    'The energies a quantum system can have are the eigenvalues of its Hamiltonian.',
  ],
  [
    'random_walk',
    'diffusion',
    'Many small random steps look like diffusion, so the spread grows as the square root of time.',
  ],
  [
    'maximum_likelihood',
    'relative_entropy',
    'The model that makes the data most likely has the least relative entropy from the data.',
  ],
  [
    'dynamic_programming',
    'recursion',
    'Dynamic programming is recursion that saves each answer, so no subproblem is solved twice.',
  ],
  [
    'hydrogen_atom',
    'spherical_coordinates',
    'The pull depends only on distance, so in these coordinates the wave function splits into a radial part and an angular part.',
  ],
  [
    'multipole_expansion',
    'legendre_series',
    'Each term of the multipole expansion carries a Legendre polynomial in the angle.',
  ],
  [
    'tunneling',
    'stellar_structure',
    'Protons in the Sun’s core are too slow to touch. They fuse because they tunnel.',
  ],
  [
    'fermi_statistics',
    'white_dwarf',
    'Electrons can’t share a state, and the pressure from that holds a white dwarf up.',
  ],
  [
    'orthogonality',
    'sturm_liouville_eigenproblem',
    'Solutions with different eigenvalues are orthogonal, which is why you can expand in them.',
  ],
  [
    'markov_chain',
    'ising',
    'Ising models are simulated with a Markov chain that flips spins until it samples the Boltzmann distribution.',
  ],
  ['hartree_fock', 'mean_field', 'Both swap the pull of every other particle for its average.'],
  [
    'action_principle',
    'path_integral',
    'The path integral adds up every path, weighted by its action. The classical path is where the action is stationary.',
  ],
  [
    'commutator',
    'hamiltonian_mechanics',
    'Quantizing a classical system turns its Poisson brackets into commutators.',
  ],
  [
    'noether_theorem',
    'conservation_laws',
    'Every continuous symmetry conserves something. Shifts in time give energy, shifts in space give momentum.',
  ],
  ['lp_space', 'norm', 'Lp is the space of functions whose p-norm is finite.'],
  [
    'tightness',
    'compactness',
    'Tightness does for distributions what compactness does for points: some subsequence converges.',
  ],
  [
    'minkowski_inequality',
    'triangle_inequality',
    'Minkowski’s inequality is the triangle inequality for the Lp norm.',
  ],
  [
    'tightness',
    'diagonal_subsequence',
    'Helly’s selection theorem builds its limit from a diagonal subsequence.',
  ],
  [
    'detector_unfolding',
    'histogram',
    'Traditional unfolding corrects a histogram’s bins. OmniFold reweights events and needs no bins.',
  ],
  [
    'detector_unfolding',
    'em_algorithm',
    'Iterative Bayesian unfolding is an EM algorithm: guess the truth, reweight it to match the data, repeat.',
  ],
  [
    'gaussian_process_regression',
    'kernel_method',
    'A Gaussian process’s covariance is a kernel, the same kind kernel methods use in place of features.',
  ],
  [
    'independence',
    'mutual_information',
    'Mutual information is zero exactly when two variables are independent.',
  ],
  [
    'cyclic_group',
    'public_key_encryption',
    'ElGamal encryption works in a cyclic group where powers are easy to take and hard to undo.',
  ],
  [
    'np_completeness',
    'zero_knowledge',
    'Given one-way functions, every NP statement has a zero-knowledge proof. It’s enough to give one for an NP-complete problem.',
  ],
  [
    'structure_learning',
    'np_completeness',
    'Finding the best-scoring network is NP-hard, which is why people search greedily.',
  ],
  [
    'markov_chain',
    'dfa',
    'Both are states joined by arrows. A DFA’s next state is set by the input, a Markov chain’s by chance.',
  ],
  [
    'quotient_ring',
    'computer_arithmetic',
    'Fixed-width integers wrap around, so they are the integers mod 2ⁿ: a quotient ring.',
  ],
  [
    'conv_layer',
    'convolution',
    'Both slide one function along another and add up the products. The layer just skips the flip.',
  ],
  [
    'fourier_transform',
    'diffraction_limit',
    'Far from an opening, the light wave is the opening’s Fourier transform, so a wider telescope makes a smaller spot.',
  ],
  [
    'wave_equation',
    'gravitational_wave',
    'Small ripples in the metric obey the wave equation, moving at the speed of light.',
  ],
  [
    'hydrogen_atom',
    'central_force',
    'The electron feels a central force, so angular momentum is conserved, as it is for a planet in orbit.',
  ],
  ['precession', 'spin', 'A spin in a magnetic field precesses like a tilted top in gravity.'],
  [
    'coupling_mass_dimension',
    'renormalization_group',
    'At weak coupling, a coupling’s mass dimension says whether it grows or fades as you zoom out.',
  ],
  [
    'spontaneous_symmetry_breaking',
    'order_parameter',
    'The order parameter is zero while the symmetry holds and nonzero once it breaks.',
  ],
  [
    'gaussian_integral',
    'equipartition',
    'Each squared term in the energy gives a Gaussian integral, and each one adds ½kT.',
  ],
  [
    'connected_diagram',
    'virial_expansion',
    'Taking a logarithm leaves only the connected diagrams, for a real gas as for a quantum field.',
  ],
  [
    'eigenvalue',
    'linearization',
    'Linearize near a fixed point, and the eigenvalues say whether nearby motion dies out or grows.',
  ],
  [
    'proof_of_work',
    'poisson_law',
    'Blocks turn up at random at a steady rate, so the number in an hour is close to Poisson.',
  ],
  [
    'gauge_redundancy',
    'vector_potential',
    'Adding a gradient to the vector potential changes nothing you can measure.',
  ],
  [
    'lorentz_transformation',
    'magnetic_field',
    'Changing frame mixes electric and magnetic fields, so what looks magnetic in one is partly electric in another.',
  ],
  [
    'scheduling',
    'queue',
    'Round-robin scheduling is a queue: run the front process a while, then send it to the back.',
  ],
];

// Pairs that sound related and aren't, with what each one really is.
export const lookalikes = [
  [
    'normal_subgroup',
    'normal_distribution',
    'Same word only. One is a subgroup that conjugation leaves alone, the other is the bell curve.',
  ],
  [
    'simple_group',
    'simple_function',
    'A simple group can’t be broken into a normal subgroup and a quotient. A simple function takes finitely many values.',
  ],
  [
    'field',
    'electric_field',
    'A field in algebra is a number system where you can divide. An electric field gives the force on a charge at every point.',
  ],
  [
    'partial_order',
    'order_parameter',
    'One ranks the elements of a set. The other measures how lined up a material is.',
  ],
  [
    'conjugacy_class',
    'harmonic_conjugate',
    'One is a group’s elements up to a change of view. The other is the missing imaginary part of a holomorphic function.',
  ],
  [
    'characteristic_function',
    'characteristic_polynomial',
    'One is the Fourier transform of a distribution. The other has a matrix’s eigenvalues as its roots.',
  ],
  [
    'stack',
    'image_stacking',
    'One is last in, first out. The other averages many exposures to cut the noise.',
  ],
  [
    'harmonic_function',
    'harmonic_oscillator',
    'A harmonic function equals its average over any circle. A harmonic oscillator is a mass on a spring, done with quantum mechanics.',
  ],
  [
    'completion_of_measure',
    'np_completeness',
    'One adds the subsets of null sets. The other marks the hardest problems in NP.',
  ],
  [
    'distribution_function',
    'distributed_consensus',
    'One says how probability is spread over numbers. The other is many computers agreeing.',
  ],
  [
    'action_principle',
    'mass_action',
    'Mass action is about chemicals reaching balance. Its “action” isn’t the integral of a Lagrangian.',
  ],
  [
    'lorentz_group_representation',
    'data_representation',
    'One turns group elements into matrices. The other turns numbers into bits.',
  ],
  [
    'image_charges',
    'image_classification',
    'One swaps a conductor for imaginary charges. The other puts labels on pictures.',
  ],
  [
    'self_attention',
    'self_government',
    'Only the word “self”. One weighs the words in a sentence, the other is people ruling themselves.',
  ],
  [
    'diagonalization',
    'diagonal_subsequence',
    'One finds a basis where a matrix is diagonal. The other takes the nth term of the nth subsequence.',
  ],
  [
    'composition_series',
    'fourier_series',
    'A composition series is a chain of subgroups. Nothing gets added up.',
  ],
  [
    'laurent_series',
    'time_series_photometry',
    'One is a sum of powers of z. The other is a star’s brightness over time.',
  ],
  [
    'berry_phase',
    'phase_portrait',
    'A Berry phase is an angle a quantum state picks up. A phase portrait draws every path a system can take.',
  ],
  [
    'integral_domain',
    'contour_integral',
    'Nothing is integrated in an integral domain. It’s a ring where two nonzero things never multiply to zero.',
  ],
  [
    'center_of_group',
    'center_of_mass',
    'A group’s center is what commutes with everything. The center of mass is an average position.',
  ],
  [
    'support_and_atoms',
    'bohr_model',
    'An atom of a distribution is one point with its own probability. No electrons.',
  ],
  [
    'atomic_operations',
    'atomic_spectra',
    'Atomic code can’t be interrupted halfway. Atomic spectra are the light atoms give off.',
  ],
  [
    'zero_divisor',
    'zero_knowledge',
    'One is a nonzero thing that multiplies to zero. The other proves a claim and reveals nothing else.',
  ],
  [
    'regularization',
    'regular_language',
    'One tames an infinite integral. The other is a set of strings that a finite machine can check.',
  ],
  [
    'exchange_symmetry',
    'symmetric_encryption',
    'One swaps identical particles. The other uses one key to lock and unlock.',
  ],
  [
    'lambda_system',
    'linear_ode_system',
    'A λ-system is a family of sets. Nothing evolves in time.',
  ],
  [
    'loop_diagram',
    'agent_loop',
    'One is a closed path in a Feynman diagram. The other is an agent acting, looking and acting again.',
  ],
  [
    'gaussian_integers',
    'gaussian_integral',
    'Only Gauss is shared. One is the numbers a + bi with whole a and b, the other is the area under a bell curve.',
  ],
  [
    'schwarz_lemma',
    'schwarzschild_metric',
    'Two different people: Hermann Schwarz and Karl Schwarzschild.',
  ],
  [
    'cayley_theorem',
    'cayley_transform',
    'Both are Cayley’s. One puts any group inside permutations, the other maps a half-plane to a disc.',
  ],
  [
    'lagrange_theorem',
    'euler_lagrange_equations',
    'Both are Lagrange’s. One says a subgroup’s size divides the group’s, the other finds the path of stationary action.',
  ],
  [
    'cauchy_theorem_finite_groups',
    'cauchy_theorem',
    'Both are Cauchy’s. One finds an element of prime order, the other makes a closed integral zero.',
  ],
  [
    'uncertainty_principle',
    'measurement_uncertainty',
    'More data shrinks measurement uncertainty. The uncertainty principle is about the state itself and doesn’t budge.',
  ],
  [
    'uncertainty_principle',
    'chaotic_dynamics',
    'Chaos has no randomness in it. It’s hard to predict because tiny differences grow.',
  ],
  [
    'dropout',
    'truncation',
    'Dropout switches off random neurons in training. Truncation cuts off large values in a proof.',
  ],
  [
    'length_contraction',
    'hubble_law',
    'Length contraction comes from relative motion. The Hubble law comes from space itself expanding.',
  ],
  [
    'markov_chain',
    'blockchain',
    'One is a random process where only the present matters. The other is a record that keeps its whole past.',
  ],
  [
    'observable',
    'non_measurable_set',
    'A non-measurable set has no size you can assign. That has nothing to do with measuring a particle.',
  ],
  [
    'solvable_group',
    'decidability',
    'A solvable group breaks down into abelian steps. A decidable problem has a program that always finishes.',
  ],
  ['length_contraction', 'compression', 'One shortens a moving ruler. The other shortens a file.'],
];
