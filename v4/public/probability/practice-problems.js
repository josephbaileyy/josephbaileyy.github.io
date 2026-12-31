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
  },
  {
    "id": "repair-union-bound",
    "title": "Disjointization gives an inequality",
    "source": "Adapted study exercise from the Homework 1 union-bound correction (Dembo 1.1.4(b)).",
    "prompt": [
      "For events $A_1,A_2,\\ldots$ in a probability space, prove $$\\mathbb P\\left(\\bigcup_{n\\ge1}A_n\\right)\\le\\sum_{n\\ge1}\\mathbb P(A_n).$$ Repair the proposed proof and give an example where the inequality is strict."
    ],
    "flawed": [
      "The union has probability $\\sum_n\\mathbb P(A_n)$ by countable additivity. Overlap only changes which disjoint pieces represent the same sum, so equality still holds."
    ],
    "hints": [
      "Replace each event by the part not already covered by earlier events.",
      "Countable additivity applies to those new pieces, whose probabilities are at most the original ones."
    ],
    "solution": [
      "Put $B_1=A_1$ and $$B_n=A_n\\setminus\\bigcup_{j<n}A_j\\quad(n\\ge2).$$ Each $B_n$ is measurable, the $B_n$ are pairwise disjoint, $B_n\\subseteq A_n$, and $\\bigcup_nB_n=\\bigcup_nA_n$. Hence $$\\mathbb P\\left(\\bigcup_nA_n\\right)=\\sum_n\\mathbb P(B_n)\\le\\sum_n\\mathbb P(A_n).$$ The equality belongs to the disjoint pieces; monotonicity supplies the inequality.",
      "For strictness take $A_1=A_2=\\Omega$ and $A_n=\\varnothing$ for $n\\ge3$. The union has probability $1$, whereas the displayed sum of original probabilities is $2$."
    ],
    "checks": [
      "Define measurable disjoint pieces.",
      "Show the union is preserved.",
      "Do not replace an inequality by equality for overlapping events."
    ],
    "entries": [
      "1.1.4"
    ],
    "lectures": [
      "l1-s2"
    ]
  },
  {
    "id": "repair-sum-dct",
    "title": "Exchange a signed series and expectation legally",
    "source": "Adapted study exercise from the Homework 4 signed-summation correction (Dembo 1.3.65(a)).",
    "prompt": [
      "Let $X$ be integrable, let $A_n\\in\\mathcal F$, $n\\ge0$, be disjoint, and set $A=\\bigcup_{n\\ge0}A_n$. Prove that $$\\sum_{n\\ge0}\\mathbb E[X\\mathbf1_{A_n}]$$ converges absolutely and equals $\\mathbb E[X\\mathbf1_A]$. Make every limiting step precise."
    ],
    "flawed": [
      "Every term $X\\mathbf1_{A_n}$ is bounded in absolute value by $|X|$. Therefore the entire infinite series of their absolute expectations is at most $\\mathbb E|X|$, and expectation can be moved through the sum directly."
    ],
    "hints": [
      "Define the finite partial-sum variables before invoking dominated convergence.",
      "Use disjointness to bound the absolute-value partial sums by one copy of |X|, then take a limit."
    ],
    "solution": [
      "Define $$S_N=\\sum_{n=0}^{N}X\\mathbf1_{A_n}=X\\mathbf1_{\\cup_{n=0}^{N}A_n}.$$ Disjointness gives $S_N\\to X\\mathbf1_A$ pointwise and $|S_N|\\le|X|$, with $\\mathbb E|X|<\\infty$. DCT and finite linearity yield $$\\mathbb E[X\\mathbf1_A]=\\lim_{N\\to\\infty}\\mathbb E S_N=\\lim_{N\\to\\infty}\\sum_{n=0}^{N}\\mathbb E[X\\mathbf1_{A_n}].$$",
      "For every finite $N$, $$\\sum_{n=0}^{N}|\\mathbb E[X\\mathbf1_{A_n}]|\\le\\sum_{n=0}^{N}\\mathbb E[|X|\\mathbf1_{A_n}]=\\mathbb E[|X|\\mathbf1_{\\cup_{n=0}^{N}A_n}]\\le\\mathbb E[|X|\\mathbf1_A]<\\infty.$$ The nonnegative numerical partial sums increase and are bounded, so the series of absolute expectations converges. This also justifies the signed series identified above.",
      "A termwise bound alone would not bound an infinite sum by one term. The missing ingredient is that disjoint supports make every finite sum of absolute integrands at most $|X|$."
    ],
    "checks": [
      "Apply DCT to finite partial-sum variables.",
      "State pointwise convergence and an integrable dominating variable.",
      "Prove absolute convergence with bounded numerical partial sums.",
      "Keep the upper summation limit finite inside the N-limit."
    ],
    "entries": [
      "1.3.34",
      "1.3.65"
    ],
    "lectures": [
      "l6-s3"
    ]
  },
  {
    "id": "repair-normalized-density",
    "title": "Common mass, the zero case, and signed differences",
    "source": "Adapted study exercise from the Homework 4 normalization and sign corrections (Dembo 1.3.65(b)–(c)).",
    "prompt": [
      "First show that if $Z\\ge0$ and $0<\\mathbb E Z<\\infty$, then $$Q(B)=\\frac{\\mathbb E[Z\\mathbf1_B]}{\\mathbb E Z},\\qquad B\\in\\mathcal F,$$ defines a probability measure.",
      "Now suppose $X,Y\\ge0$, $\\mathbb E X=\\mathbb E Y<\\infty$, and $\\mathbb E[X\\mathbf1_B]=\\mathbb E[Y\\mathbf1_B]$ for every $B$ in a pi-system $\\mathcal P$ with $\\sigma(\\mathcal P)=\\mathcal F$. Use normalized measures to prove $X=Y$ almost surely."
    ],
    "flawed": [
      "Divide by $\\mathbb E X$ and $\\mathbb E Y$ to get two probability measures. They agree everywhere by uniqueness. Then $(X-Y)\\mathbf1_{\\{Y>X\\}}$ is nonnegative with zero expectation, so it vanishes; the other side is the same."
    ],
    "hints": [
      "Before dividing, separate the case where the common expectation is zero.",
      "After uniqueness, use a nonnegative difference on each of the events {X>Y} and {Y>X}."
    ],
    "solution": [
      "Nonnegativity of $Z$ makes $Q$ nonnegative. Its zero-set value is $Q(\\varnothing)=0$, and $Q(\\Omega)=1$. For disjoint $B_n$, the signed-summation result applied to integrable $Z$ gives $$Q\\left(\\bigcup_nB_n\\right)=\\frac{\\sum_n\\mathbb E[Z\\mathbf1_{B_n}]}{\\mathbb E Z}=\\sum_nQ(B_n).$$ Thus $Q$ is a probability measure; the positive finite denominator is essential.",
      "Put $c=\\mathbb E X=\\mathbb E Y$. If $c=0$, nonnegativity immediately gives $X=Y=0$ almost surely. If $c>0$, define $$Q_X(B)=\\mathbb E[X\\mathbf1_B]/c,\\qquad Q_Y(B)=\\mathbb E[Y\\mathbf1_B]/c.$$ These are probability measures agreeing on the generating pi-system. The pi-lambda uniqueness theorem gives equality on every $B\\in\\mathcal F$. Multiplying by the same denominator $c$ shows $\\mathbb E[(X-Y)\\mathbf1_B]=0$ for every such $B$.",
      "For $B=\\{X>Y\\}$, the integrable variable $(X-Y)\\mathbf1_B$ is nonnegative with zero expectation, so $\\mathbb P(X>Y)=0$. For $C=\\{Y>X\\}$ use $(Y-X)\\mathbf1_C$, which is nonnegative and has zero expectation by the same equality with its sign reversed. Thus $\\mathbb P(Y>X)=0$, and $X=Y$ almost surely."
    ],
    "checks": [
      "Require Z nonnegative and its expectation positive and finite.",
      "Handle common mass zero before normalization.",
      "Use equal total mass and a generating pi-system for uniqueness.",
      "Multiply by the common denominator.",
      "Reverse the difference on the second sign event."
    ],
    "entries": [
      "1.1.39",
      "1.3.8",
      "1.3.58",
      "1.3.65"
    ],
    "lectures": [
      "l2-s5",
      "l5-s1",
      "l6-s6"
    ]
  },
  {
    "id": "repair-infinite-products",
    "title": "Finite independence needs a limiting step",
    "source": "Adapted study exercise from the Homework 4 infinite-product correction (Dembo 1.4.18(b)–(c)).",
    "prompt": [
      "Fix $s>1$, let $\\zeta(s)=\\sum_{k=1}^{\\infty}k^{-s}$, and let $X$ take values in the positive integers with $\\mathbb P(X=k)=k^{-s}/\\zeta(s)$. For each prime $p$ let $D_p=\\{p\\mid X\\}$. Prove $$\\mathbb P(X=1)=\\prod_{p\\ \\mathrm{prime}}(1-p^{-s})=\\frac1{\\zeta(s)},$$ defining the infinite product through finite products. Also show that the probability $X$ is squarefree is $1/\\zeta(2s)$."
    ],
    "flawed": [
      "The prime divisibility events are independent, so independence directly turns the countably infinite intersection of their complements into the product. No limiting argument is necessary."
    ],
    "hints": [
      "Compute the probability that a fixed positive integer divides X. Check mutual independence for finite prime families.",
      "Enumerate the primes and identify a decreasing sequence of finite-intersection events."
    ],
    "solution": [
      "For any positive integer $d$, $$\\mathbb P(d\\mid X)=\\sum_{k\\ge1}\\frac{(dk)^{-s}}{\\zeta(s)}=d^{-s}.$$ For distinct primes $p_1,\\ldots,p_m$, divisibility by all is divisibility by their product, so $$\\mathbb P\\left(\\bigcap_{j=1}^{m}D_{p_j}\\right)=\\prod_{j=1}^{m}p_j^{-s}.$$ The same computation applies to every finite subfamily, proving mutual independence. Their complements are mutually independent as well, by finite inclusion-exclusion.",
      "Enumerate all primes as $p_1,p_2,\\ldots$ and set $E_m=\\bigcap_{j=1}^{m}D_{p_j}^c$. Then $E_m\\downarrow\\{X=1\\}$, because every integer greater than one has a prime divisor. Finite independence and continuity from above of probability give $$\\mathbb P(X=1)=\\lim_{m\\to\\infty}\\mathbb P(E_m)=\\lim_{m\\to\\infty}\\prod_{j=1}^{m}(1-p_j^{-s}).$$ This limit defines the infinite product. The given mass function makes its value $1/\\zeta(s)$.",
      "For squarefreeness replace $D_p$ by $H_p=\\{p^2\\mid X\\}$. Distinct finite families have intersection probability $\\prod_jp_j^{-2s}$, so the same decreasing-event argument gives $$\\mathbb P(X\\text{ is squarefree})=\\prod_p(1-p^{-2s})=\\frac1{\\zeta(2s)}.$$ The last equality is the just-proved identity with exponent $2s>1$."
    ],
    "checks": [
      "Check every finite subfamily for mutual independence.",
      "Define the infinite product as a limit of finite products.",
      "Name continuity from above and identify the limiting event.",
      "Use prime-square divisibility for squarefreeness."
    ],
    "entries": [
      "1.1.4",
      "1.4.2",
      "1.4.18"
    ],
    "lectures": [
      "l2-s6",
      "l7-s3"
    ]
  },
  {
    "id": "repair-zero-expectation",
    "title": "A zero signed mean can hide cancellation",
    "source": "Adapted study exercise from the Homework 4 zero-expectation correction (Lp part 2).",
    "prompt": [
      "Decide whether every integrable random variable $Z$ with $\\mathbb E Z=0$ must be zero almost surely. Give a counterexample if necessary, state and prove the correct nonnegative version, and explain how it proves definiteness of $(\\mathbb E|X|^p)^{1/p}$ for $p>0$."
    ],
    "flawed": [
      "If an integrable variable is positive anywhere or negative anywhere, its expectation cannot be zero. Therefore $\\mathbb E Z=0$ forces $Z=0$ almost surely."
    ],
    "hints": [
      "Try a variable taking two opposite values with equal probability.",
      "For a nonnegative variable, bound it below by a positive constant times an indicator of a threshold event."
    ],
    "solution": [
      "The claim is false for signed variables. On two equally likely outcomes let $Z$ take values $1$ and $-1$. Then $\\mathbb E Z=0$ while $\\mathbb P(Z\\ne0)=1$; the signed contributions cancel.",
      "If $Z\\ge0$ and $\\mathbb E Z=0$, then for each integer $m\\ge1$, $$0=\\mathbb E Z\\ge\\frac1m\\mathbb P(Z\\ge1/m).$$ All these probabilities are zero. Since $\\{Z>0\\}=\\bigcup_{m\\ge1}\\{Z\\ge1/m\\}$, countable subadditivity gives $Z=0$ almost surely. The converse follows by invariance of the integral under almost-sure equality.",
      "For a finite $p>0$, the quantity $|X|^p$ is nonnegative. Thus $$\\|X\\|_p=0\\quad\\Longleftrightarrow\\quad\\mathbb E|X|^p=0\\quad\\Longleftrightarrow\\quad X=0\\ \\text{almost surely}.$$ This is definiteness on equivalence classes. It does not establish the triangle inequality when $p<1$."
    ],
    "checks": [
      "Distinguish signed and nonnegative variables.",
      "Use countably many positive thresholds.",
      "Apply the criterion to |X|^p, not to X itself.",
      "Interpret zero as the zero almost-sure equivalence class."
    ],
    "entries": [
      "1.3.2",
      "1.3.8"
    ],
    "lectures": [
      "l5-s1",
      "l5-s7"
    ]
  },
  {
    "id": "repair-below-one",
    "title": "Why the ordinary triangle inequality stops at one",
    "source": "Adapted study exercise on the exponent qualification in Homework 4 Lp parts 2 and 6.",
    "prompt": [
      "Fix $0<p<1$. On a probability space with two equally likely outcomes, let $U=(1,0)$ and $V=(0,1)$. Test the triangle inequality for $\\|X\\|_p=(\\mathbb E|X|^p)^{1/p}$. Then prove the valid inequality $$\\mathbb E|X+Y|^p\\le\\mathbb E|X|^p+\\mathbb E|Y|^p$$ and explain what it says about closure under addition."
    ],
    "flawed": [
      "Minkowski holds for every positive exponent, since the proof only takes a positive root. Hence the moment quantity is a norm for all $p>0$."
    ],
    "hints": [
      "Compute both individual quantities and the quantity of the sum before using any theorem.",
      "For 0<p<1, prove (a+b)^p≤a^p+b^p for nonnegative a,b, then apply the ordinary absolute-value inequality."
    ],
    "solution": [
      "Here $U+V=(1,1)$, so $\\|U+V\\|_p=1$, while $$\\|U\\|_p+\\|V\\|_p=2(1/2)^{1/p}=2^{1-1/p}<1.$$ Thus the triangle inequality fails, and this quantity is not a norm.",
      "For $a>0$, set $t=b/a\\ge0$. The function $r(t)=1+t^p-(1+t)^p$ has $r(0)=0$ and $r'(t)=p[t^{p-1}-(1+t)^{p-1}]\\ge0$ for $t>0$, since $p-1<0$. Hence $(a+b)^p\\le a^p+b^p$; if $a=0$, the claim is immediate. Therefore $$|X+Y|^p\\le(|X|+|Y|)^p\\le|X|^p+|Y|^p.$$ Integrating proves the stated inequality.",
      "If $X,Y\\in L^p$, the right side is finite, so $X+Y\\in L^p$ despite the failure of the norm triangle inequality. On $L^p$ almost-sure classes, $d_p(X,Y)=\\mathbb E|X-Y|^p$ is a metric: definiteness uses the nonnegative zero-integral criterion, symmetry is immediate, and the power inequality proves its triangle inequality."
    ],
    "checks": [
      "Use the two-outcome probabilities in every moment.",
      "Do not invoke Minkowski outside p≥1.",
      "Prove the power inequality and state its consequence."
    ],
    "entries": [
      "1.3.8",
      "1.3.18"
    ],
    "lectures": [
      "l5-s6"
    ]
  }
];
