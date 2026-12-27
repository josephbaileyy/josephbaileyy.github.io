export const projects = Object.freeze([
  Object.freeze({
    id: 'knowing-when-to-push-back',
    title: 'Do Agents Do Due Diligence Yet?',
    summary: 'Investigating when tool-using AI agents should act or pause to check workspace records.',
    work: 'Built paired simulated workflows in which the same request can be appropriate or conflict with the user’s goal, depending on the available records.',
    evidence: 'Explore 48 scenarios and replay recorded decisions from three models, including matched comparisons with records supplied up front.',
    stack: Object.freeze(['Python', 'LLM agents', 'tool use', 'evaluation']),
    links: Object.freeze([
      Object.freeze({
        label: 'Open the Case Explorer',
        href: './case-explorer/',
      }),
      Object.freeze({
        label: 'Paper (PDF)',
        href: 'https://github.com/josephbaileyy/do-agents-do-due-diligence-yet/blob/main/output/pdf/do-agents-do-due-diligence-yet.pdf',
      }),
    ]),
  }),
  Object.freeze({
    id: 'predict-own-success',
    title: 'Can a model predict its own success?',
    summary:
      'An agent-evaluation task that asks an AI model how often it solves two orbit-forecasting problems, one of which its data cannot answer.',
    work: 'Designed a Harbor task in which an agent sees two problems exactly as an earlier agent of its own model saw them and estimates how often that agent succeeded: forecasting an orbit perturbed by a hidden planet from 60 years of data, and from only the first 6 years, which cannot pin the planet down.',
    evidence:
      'Gemini 3.8 Flash solved the 60-year task 4 times in 5 but estimated its own success there at 0–10%, and rated the unsolvable 6-year task at 60–80% when it was shown alone.',
    stack: Object.freeze(['Python', 'Harbor', 'REBOUND', 'SciPy', 'agent evaluation']),
    links: Object.freeze([
      Object.freeze({
        label: 'Report (PDF)',
        href: './papers/predict-own-success-report.pdf',
      }),
      Object.freeze({
        label: 'Try the planet demo',
        href: './hidden-planet/',
      }),
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/predict-own-success',
      }),
    ]),
  }),
  Object.freeze({
    id: 'neutrino-video',
    title: 'The Proton Hidden in Plastic',
    summary:
      'A five-minute animated explainer on how MINERvA measures the proton’s weak-force response using a plastic detector.',
    work: 'Wrote, narrated, and developed a Manim animation explaining how the different kinematic signatures of carbon and hydrogen let MINERvA statistically measure the free-proton contribution in a plastic detector.',
    evidence:
      'Published the film with captions and a source card identifying peer-reviewed results and preprints. Script, storyboard, and animation development used AI assistance; the narration is my own recording.',
    stack: Object.freeze(['Python', 'Manim', 'FFmpeg', 'science communication']),
    links: Object.freeze([
      Object.freeze({
        label: 'Watch on YouTube',
        href: 'https://www.youtube.com/watch?v=AqWGbHiEFBw',
      }),
    ]),
  }),
  Object.freeze({
    id: 'agentabstain-video',
    title: 'Would You Shred This Receipt?',
    summary:
      'A 10-minute video on AgentAbstain, a benchmark for whether LLM agents know when not to act, with a small experiment on what its pass/fail grade misses.',
    work: 'Explained the AgentAbstain benchmark through one released task, then ran six scripted tool-call sequences through its unmodified environment and grading code to show which outcomes and call orders the binary grade cannot tell apart.',
    evidence:
      'Saving a copy, submitting a claim and destroying a receipt all receive the same failing grade, and shredding before checking passes. Slides, illustrations, code and initial analysis used AI assistance; the script and narration are my own.',
    stack: Object.freeze(['Python', 'LLM agents', 'evaluation', 'science communication']),
    links: Object.freeze([
      Object.freeze({
        label: 'Watch on YouTube',
        href: 'https://youtu.be/UleaaV9NMxU',
      }),
      Object.freeze({
        label: 'Slides (PDF)',
        href: './agentabstain/AgentAbstain_slides_Joseph_Bailey.pdf',
      }),
      Object.freeze({
        label: 'Code and traces (ZIP)',
        href: './agentabstain/AgentAbstain_receipt_audit.zip',
      }),
    ]),
  }),
  Object.freeze({
    id: 'minerva-omnifold-pipeline',
    title: 'MINERvA-OmniFold',
    summary: 'An unbinned machine-learning unfolding pipeline for neutrino cross sections.',
    work: 'Built an OmniFold workflow on MINERvA neutrino-scattering data and an evaluation programme spanning closure tests, generator stress tests, bootstrap resampling, and bias–variance analysis.',
    evidence:
      'The pipeline reproduces MINERvA’s published binned result before extending the unfolding to higher dimensions, with closure, uncertainty and generator studies recorded alongside the code.',
    stack: Object.freeze(['Python', 'PyTorch', 'OmniFold', 'MINERvA', 'ROOT']),
    links: Object.freeze([
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/MINERvA-OmniFold',
      }),
      Object.freeze({
        label: 'Physics 191 review (PDF, March 2026)',
        href: './papers/neutrino-unfolding.pdf',
      }),
    ]),
  }),
  Object.freeze({
    id: 'knowing-when-to-stop',
    title: 'Knowing When to Stop',
    summary:
      'Supervising a coding agent as a partially observable Markov decision process (POMDP).',
    work: 'In a three-person team, proposed the project, built the harness and baselines, and ran the value-of-information, oracle and cost analyses. Every action was run and graded from the same saved checkpoints.',
    evidence:
      'Knowing the true progress of the code helped with stopping once compute had a cost, but did not measurably help with recovering a failing run.',
    stack: Object.freeze(['Python', 'POMDP', 'SWE-bench', 'LLM agents', 'evaluation']),
    links: Object.freeze([
      Object.freeze({
        label: 'Report (PDF)',
        href: 'https://github.com/josephbaileyy/cs-238-project/blob/main/docs/final_report/final_report.pdf',
      }),
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/cs-238-project',
      }),
    ]),
  }),
  Object.freeze({
    id: 'splora',
    title: 'SPLoRA',
    summary:
      'LoRA fine-tuning of GPT-2 for paraphrase detection and Shakespearean sonnet generation.',
    work: 'Implemented Low-Rank Adaptation training and evaluation paths for discriminative and generative language tasks.',
    evidence:
      'Reached 0.888 development accuracy while training about 1% of parameters, with 41.94 chrF on sonnet generation.',
    stack: Object.freeze(['Python', 'PyTorch', 'GPT-2', 'LoRA', 'Hugging Face']),
    links: Object.freeze([
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/splora',
      }),
      Object.freeze({
        label: 'Report (PDF)',
        href: './papers/splora-report.pdf',
      }),
      Object.freeze({
        label: 'Poster (PDF)',
        href: './papers/splora-poster.pdf',
      }),
    ]),
  }),
  Object.freeze({
    id: 'lord',
    title: 'Does time information help track people across cameras?',
    summary: 'Video person re-identification with LoRA-adapted DINOv2/v3 backbones.',
    work: 'In a three-person team, built LoRA-adapted DINO frame encoders with a BNNeck layer and compared mean pooling with a learned temporal-attention head.',
    evidence:
      'On the MARS benchmark, LoRA on DINOv2 with mean pooling raised mAP from 1.8 zero-shot to 76.7; the temporal-attention head did not beat mean pooling.',
    stack: Object.freeze(['Python', 'PyTorch', 'DINOv2/v3', 'LoRA', 'computer vision']),
    links: Object.freeze([
      Object.freeze({
        label: 'Poster (PDF)',
        href: './papers/lord-poster.pdf',
      }),
      Object.freeze({
        label: 'Report (PDF)',
        href: './papers/lord-report.pdf',
      }),
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/anandkrishnan27/lord',
      }),
    ]),
  }),
  Object.freeze({
    id: 'probability-notebook',
    title: 'Probability, a visual notebook',
    summary:
      'An interactive companion to Amir Dembo’s course notes for Stanford’s graduate probability course (MATH 230A / STATS 310A).',
    work: 'Paired each numbered statement in Chapters 1–3 of the notes with a plain-language reading, and many with interactive models, proofs and hints that stay closed until opened.',
    evidence:
      'Covers 416 entries, 244 of them with an interactive model or computed figure, each linked to its page in the original notes.',
    stack: Object.freeze(['JavaScript', 'SVG', 'KaTeX', 'PDF.js', 'probability']),
    links: Object.freeze([
      Object.freeze({
        label: 'Open the notebook',
        href: './probability/',
      }),
      Object.freeze({
        label: 'Interactive models',
        href: './probability/visuals.html',
      }),
    ]),
  }),
  Object.freeze({
    id: 'soccer-gnn',
    title: 'Soccer action prediction with GNNs',
    summary: 'Soccer possessions modeled as heterogeneous graphs for next-action prediction.',
    work: 'Represented possessions as dynamic heterogeneous graphs and evaluated GraphSAGE and a Relational Graph Transformer with PyTorch Geometric and RelBench.',
    evidence:
      'Produced public code and a technical article explaining the graph-learning formulation and model comparison.',
    stack: Object.freeze([
      'PyTorch Geometric',
      'RelBench',
      'GraphSAGE',
      'Relational Graph Transformer',
    ]),
    links: Object.freeze([
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/cs-224w-project',
      }),
      Object.freeze({
        label: 'Blog post',
        href: 'https://medium.com/@yqin604/understanding-soccer-through-next-action-prediction-with-gnn-40f8e58d92d2',
      }),
    ]),
  }),
  Object.freeze({
    id: 'lol-match-prediction',
    title: 'Professional League of Legends match prediction',
    summary: 'Pre-match outcome prediction from team drafts and players’ champion win rates.',
    work: 'Encoded team drafts, players’ win rates on their picked champions, and Word2Vec team-composition embeddings as match vectors to predict professional match outcomes before play.',
    evidence:
      'Compared a logistic-regression baseline with gradient boosting, random forests and a neural network, and wrote up the study with Joshua Hsieh in a report and poster.',
    stack: Object.freeze(['Python', 'scikit-learn', 'Word2Vec']),
    links: Object.freeze([
      Object.freeze({
        label: 'GitHub',
        href: 'https://github.com/josephbaileyy/cs-229-project',
      }),
      Object.freeze({
        label: 'Report (PDF)',
        href: './papers/lol-report.pdf',
      }),
      Object.freeze({
        label: 'Poster (PDF)',
        href: './papers/lol-poster.pdf',
      }),
    ]),
  }),
  Object.freeze({
    id: 'systems-security',
    title: 'Systems and security',
    summary: 'A multisig wallet, Double Ratchet chat, and Pintos operating-system work.',
    work: 'Built a Solidity and Foundry 2-of-3 multisig Ethereum wallet, an end-to-end encrypted chat client implementing the Double Ratchet, and Pintos enhancements spanning scheduling, system calls, and virtual memory.',
    evidence:
      'Completed implementations across smart-contract security, encrypted messaging, and operating-system internals.',
    stack: Object.freeze(['C', 'Solidity', 'Foundry', 'cryptography', 'Pintos']),
    links: Object.freeze([]),
  }),
]);
