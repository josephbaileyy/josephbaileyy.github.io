// Editorial practice problems. Source statements in dist/content/ remain unchanged.
// Solution arrays are rendered only inside the practice page answer disclosures.
export const repairProblems = [
  {
    "id": "repair-pairs",
    "title": "What a pair partition can distinguish",
    "source": "Adapted study exercise based on the 2017 midterm pair-partition questions (restated; editorial repair exercise).",
    "prompt": [
      "Let $\\Omega=\\mathbb N_0=\\{0,1,2,\\ldots\\}$, $J_k=\\{2k,2k+1\\}$ for $k\\ge0$, and $\\mathcal G=\\sigma(J_k:k\\ge0)$. Describe every set in $\\mathcal G$, prove $\\mathcal G\\ne2^\\Omega$, and characterize the real-valued $\\mathcal G$-measurable functions. Give one real function that is not $\\mathcal G$-measurable."
    ],
    "flawed": [
      "The function $h(n)=\\lfloor n/2\\rfloor$ takes infinitely many values. Since the generators are only two-point sets, $h$ cannot be $\\mathcal G$-measurable; this proves $\\mathcal G\\ne2^\\Omega$."
    ],
    "hints": [
      "Build the class of sets that either contain both members of each pair or contain neither. Check its sigma-algebra properties.",
      "Test a function by taking inverse images of Borel sets. Infinite range alone says nothing about measurability."
    ],
    "solution": [
      "Let $\\mathcal C=\\{\\bigcup_{k\\in I}J_k:I\\subseteq\\mathbb N_0\\}$. It contains $\\varnothing$ and $\\Omega$. Complements replace $I$ by $\\mathbb N_0\\setminus I$, and countable unions replace the index sets by their union, so $\\mathcal C$ is a sigma-algebra containing every $J_k$. Thus $\\mathcal G\\subseteq\\mathcal C$. Conversely every $I\\subseteq\\mathbb N_0$ is countable, so every union defining $\\mathcal C$ is a countable union of generators and lies in $\\mathcal G$. Therefore $\\mathcal G=\\mathcal C$.",
      "The singleton $\\{0\\}$ splits $J_0$, so $\\{0\\}\\notin\\mathcal G$ and $\\mathcal G\\ne2^\\Omega$. If a function is constant on each pair, every Borel inverse image is a union of pairs and is measurable. If a real function takes different values at the members of some pair, a Borel half-line separating those two values has an inverse image that splits that pair, so the function is not measurable.",
      "The proposed $h$ is constant on each pair and is measurable. A valid nonmeasurable example is $f(n)=n$: $$f^{-1}(( -\\infty,1/2])=\\{0\\}\\notin\\mathcal G.$$ The inputs to these functions are numbers $n$, not the sets $J_k$."
    ],
    "checks": [
      "Prove both inclusions in the description of the sigma-algebra.",
      "Use countable closure, not closure under arbitrary uncountable unions.",
      "Test a Borel inverse image.",
      "A function constant on each pair is measurable."
    ],
    "entries": [
      "1.1.14",
      "1.2.2",
      "1.2.12"
    ],
    "lectures": [
      "l1-s5",
      "l3-s2",
      "l3-s3"
    ]
  },
  {
    "id": "repair-marginal",
    "title": "Integrate out coordinates, without independence",
    "source": "Adapted study exercise based on the 2017 midterm marginal-density question (restated; editorial repair exercise).",
    "prompt": [
      "Let $X=(X_1,\\ldots,X_d)$, $d\\ge2$, have a joint Borel probability density $f:\\mathbb R^d\\to[0,\\infty]$ with respect to Lebesgue measure. For each coordinate $i$, prove that $X_i$ has a density obtained by integrating $f$ over the other $d-1$ coordinates. State the measurability and normalization checks. No independence is assumed."
    ],
    "flawed": [
      "Write $f(x_1,\\ldots,x_d)=\\prod_i f_i(x_i)$. Integrating this product shows that each $f_i$ is a marginal density, so every joint density yields independent coordinates."
    ],
    "hints": [
      "The required direction starts with the given joint density; no factorization is available.",
      "For a Borel set $B\\subseteq\\mathbb R$, write $\\mathbb P(X_i\\in B)$ as a nonnegative integral and use Tonelli."
    ],
    "solution": [
      "Fix $i$ and write $z(t,u)$ for the vector with coordinate $i$ equal to $t$ and all other coordinates given by $u\\in\\mathbb R^{d-1}$. Set $$g_i(t)=\\int_{\\mathbb R^{d-1}} f(z(t,u))\\,du.$$ The integrand is Borel measurable and nonnegative. Tonelli gives a measurable nonnegative $g_i$ and $$\\int_{\\mathbb R}g_i(t)\\,dt=\\int_{\\mathbb R^d}f(z)\\,dz=1.$$ In particular $g_i$ is finite almost everywhere; if an everywhere finite version is wanted, change it to zero on its measurable null set of infinite values.",
      "For every Borel $B$, apply Tonelli again: $$\\mathbb P(X_i\\in B)=\\int_{\\mathbb R^d}\\mathbf1_B(z_i)f(z)\\,dz=\\int_B\\left[\\int_{\\mathbb R^{d-1}}f(z(t,u))\\,du\\right]dt=\\int_Bg_i(t)\\,dt.$$ This is exactly the marginal density assertion.",
      "Factorization is unnecessary and generally false. For example, $f(x,y)=2\\mathbf1_{\\{0<x<y<1\\}}$ has marginals $g_1(x)=2(1-x)\\mathbf1_{(0,1)}(x)$ and $g_2(y)=2y\\mathbf1_{(0,1)}(y)$, whose product is positive on the positive-area triangle $0<y<x<1$, where the joint density is zero."
    ],
    "checks": [
      "Start from the given joint density.",
      "Use nonnegativity to justify Tonelli.",
      "Show the candidate is measurable and integrates to one.",
      "Verify its integral gives the probability of every Borel event.",
      "Do not introduce independence."
    ],
    "entries": [
      "1.2.40",
      "1.4.28"
    ],
    "lectures": [
      "l7-s11",
      "l8-s5"
    ]
  },
  {
    "id": "repair-indicator-limit",
    "title": "An integral limit of indicators",
    "source": "Adapted study exercise based on the 2012 practice midterm indicator-limit question (restated; editorial repair exercise).",
    "prompt": [
      "On any measure space $(\\Omega,\\mathcal F,\\mu)$, suppose $A_n\\in\\mathcal F$ and a real measurable function $f$ satisfy $$\\int_\\Omega|\\mathbf1_{A_n}-f|\\,d\\mu\\longrightarrow0.$$ Prove there is $A\\in\\mathcal F$ such that $f=\\mathbf1_A$ almost everywhere. Do not assume the sets $A_n$ converge."
    ],
    "flawed": [
      "Convergence of the integrals means $\\mathbf1_{A_n}(\\omega)\\to f(\\omega)$ for every $\\omega$. The sets therefore converge to some $A$, and their limit is $\\mathbf1_A$."
    ],
    "hints": [
      "Construct a measurable distance from $f(\\omega)$ to the two-point set $\\{0,1\\}$.",
      "Bound that distance by every error $|\\mathbf1_{A_n}-f|$, and use the zero nonnegative integral criterion."
    ],
    "solution": [
      "Define $$d(\\omega)=\\min\\{|f(\\omega)|,|1-f(\\omega)|\\}.$$ This is nonnegative and measurable. Since each $\\mathbf1_{A_n}(\\omega)$ is either zero or one, $$0\\le d(\\omega)\\le|\\mathbf1_{A_n}(\\omega)-f(\\omega)|.$$ Integrating and letting $n\\to\\infty$ gives $\\int d\\,d\\mu=0$.",
      "A nonnegative measurable function with zero integral vanishes almost everywhere, so $d=0$ almost everywhere. Thus $f\\in\\{0,1\\}$ almost everywhere. Let $A=\\{f=1\\}\\in\\mathcal F$; outside the null set where $d>0$, $f=\\mathbf1_A$.",
      "The argument uses neither pointwise convergence of the full sequence nor a limiting-set assumption. The integral inequality alone forces the limit values to lie in the closed two-point set."
    ],
    "checks": [
      "Use a measurable nonnegative distance.",
      "Prove the bound for every n.",
      "Name the zero-integral theorem and its sign hypothesis.",
      "Construct a measurable A explicitly."
    ],
    "entries": [
      "1.3.8",
      "1.3.26"
    ],
    "lectures": [
      "l5-s1",
      "l5-s8"
    ]
  }
];
