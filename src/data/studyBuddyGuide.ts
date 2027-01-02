// Local, dependency-free study guidance. Everything here runs on the device with no AI service,
// so the guide still works when AI is off or offline. It reads the learner's own text and offers
// neutral prompts; it never writes the assignment or claims to know what a teacher expects.

export type AssignmentAction = 'explain' | 'hint' | 'quiz' | 'plan';

export type AssignmentAnalysis = {
  title: string;
  summary: string;
  instructionWords: string[];
  // Instruction words worth naming in a plain-language summary (weak verbs like "use" are dropped).
  focusWords: string[];
  taskSentences: string[];
  deliverables: string[];
  constraints: string[];
  steps: string[];
  quiz: string[];
  terms: string[];
  words: number;
};

const INSTRUCTION_WORDS = [
  'explain', 'describe', 'discuss', 'calculate', 'solve', 'define', 'list', 'compare', 'contrast',
  'analyse', 'analyze', 'evaluate', 'summarise', 'summarize', 'draw', 'label', 'write', 'read',
  'answer', 'complete', 'research', 'present', 'prove', 'show', 'name', 'state', 'identify', 'use',
  'create', 'design', 'interview', 'sketch', 'graph', 'match', 'choose', 'give', 'find', 'investigate',
  'plan', 'prepare', 'review', 'revise', 'memorise', 'memorize', 'practise', 'practice', 'copy',
  'correct', 'rewrite', 'translate', 'measure', 'estimate', 'order', 'sort', 'classify', 'test',
];

// Words that appear in almost every assignment and would make useless "difficult term" prompts.
// Verbs that rarely describe what the learner must produce, so they are poor summary words.
const WEAK_SUMMARY_WORDS = new Set(['use', 'show', 'read', 'find', 'give', 'choose', 'test', 'order', 'sort', 'copy', 'match', 'label', 'state', 'name', 'complete', 'answer']);

const COMMON_WORDS = new Set([
  'assignment', 'question', 'questions', 'following', 'paragraph', 'paragraphs', 'sentence', 'sentences',
  'because', 'something', 'anything', 'yourself', 'themselves', 'important', 'information', 'activity',
  'activities', 'worksheet', 'homework', 'teacher', 'school', 'please', 'remember', 'complete',
  'completed', 'answers', 'answer', 'writing', 'written', 'understand', 'understanding', 'different',
]);

const HINTS: Record<string, string> = {
  explain: 'Start a sentence with “This means …” and give one everyday example. If you can say it to a friend, you understand it.',
  describe: 'Close your eyes and picture it, then write what you see, hear, or notice — one detail at a time.',
  discuss: 'Write one idea for and one idea against. Then say which one you think is stronger and why.',
  calculate: 'Write down what you know, then what you must find. Choose the operation that connects them before you work it out.',
  solve: 'Write the information you were given, then the one thing you must find. Try the smallest first step.',
  define: 'Say what it is, then give one example. Then say what it is not — that often makes the meaning clearer.',
  list: 'Number your ideas quickly without judging them. You can cross out the weak ones afterwards.',
  compare: 'Make two columns: what is the same, and what is different. Write one point per row.',
  contrast: 'Make two columns and look only for differences, one point per row.',
  analyse: 'Break the whole thing into parts. Ask: what are the parts, and how do they work together?',
  evaluate: 'Say what is good, what is weak, and what your judgement is. Give a reason for your judgement.',
  summarise: 'Write the main idea in one sentence. Then add only the details that are needed to understand it.',
  write: 'Plan three points before you write. One point per paragraph is enough to start.',
  draw: 'Lightly plan the space first, then add the big shapes before the small details.',
  label: 'Write the labels clearly and draw a straight line to the exact part.',
  research: 'Write your question first. Then note the source of every fact so you can check it later.',
  answer: 'Read the question twice and underline the instruction word. Answer that word, not a different one.',
  complete: 'Fill in what you are sure of first, then go back to the parts that need thinking.',
  prove: 'Write what you are given, what you must show, and each step in between with a reason.',
  investigate: 'Write what you think will happen, then what actually happened, then why they differ.',
  plan: 'List the parts you must do, put them in order, and give each part a small time limit.',
  prepare: 'Write what you need, then do the shortest task first to build momentum.',
  revise: 'Cover your notes, write what you remember, then check and fill only the gaps.',
};

const DEFAULT_HINT = 'Find the action word in the instructions — the verb that tells you what to do. Underline it, then write one sentence about what it asks for.';

const AI_PROMPTS: Record<AssignmentAction, string> = {
  explain: 'Explain what this assignment asks a learner to do, in short, age-appropriate words. Do not write the assignment or give finished answers.',
  hint: 'Give one short hint that helps the learner make their own start. Do not give the answer or write any part of the assignment for them.',
  quiz: 'Ask up to three short questions that check whether the learner understands the task. Do not give the answers.',
  plan: 'Suggest a short, ordered plan of small steps the learner can follow. Do not do the work for them.',
};

export const AI_ACTION_LABELS: Record<AssignmentAction, string> = {
  explain: 'Ask AI to explain',
  hint: 'Ask AI for another hint',
  quiz: 'Ask AI for a quiz',
  plan: 'Ask AI to help plan',
};

export function aiPromptFor(action: AssignmentAction): string {
  return AI_PROMPTS[action];
}

function title(source: string): string {
  const line = source
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find((entry) => entry.length > 2);
  if (!line) return '';
  const cleaned = line.replace(/^(?:question|q)\s*\d+\s*[).:\-]\s*/i, '').trim() || line;
  return cleaned.length > 80 ? `${cleaned.slice(0, 77).trimEnd()}…` : cleaned;
}

// Split without regex lookbehind, which some older phone browsers do not support.
function sentencesOf(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/([.!?])\s+/)
    .reduce<string[]>((parts, piece, index, all) => {
      if (index % 2 === 0) {
        const punctuation = all[index + 1] ?? '';
        const joined = `${piece}${punctuation}`.trim();
        if (joined.length > 3) parts.push(joined);
      }
      return parts;
    }, []);
}

function truncate(value: string, max: number): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= max) return trimmed;
  const slice = trimmed.slice(0, max - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > max / 2 ? slice.slice(0, lastSpace) : slice).trimEnd()}…`;
}

// Long regex captures often run on into a second instruction, so keep the first clear phrase.
function cleanPhrase(value: string): string {
  const first = value.split(/\s+(?:and|then|but|or)\s+/i)[0].trim();
  return truncate(first, 60);
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    const key = value.toLocaleLowerCase();
    if (!value || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function findDeliverables(text: string): string[] {
  const patterns = [
    /\b(?:write|prepare|create|make|draw|design)\s+(?:a|an|the)?\s*([^.;\n]{3,70})/gi,
    /\b(?:hand in|submit|upload|bring)\s+([^.;\n]{3,70})/gi,
    /\banswer\s+(?:the\s+)?(?:following\s+)?([^.;\n]{3,70})/gi,
    /\bcomplete\s+([^.;\n]{3,70})/gi,
  ];
  const found: string[] = [];
  patterns.forEach((pattern) => {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(text)) !== null && found.length < 6) {
      found.push(cleanPhrase(match[1]));
    }
  });
  return unique(found).slice(0, 3);
}

function findConstraints(text: string): string[] {
  const found: string[] = [];
  const limit = /\b(\d+)\s*(words?|pages?|paragraphs?|sentences?|marks?|minutes?)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = limit.exec(text)) !== null && found.length < 6) {
    found.push(`${match[1]} ${match[2].toLocaleLowerCase()}`);
  }
  const phrases = /\b(?:at least|no more than|not more than|less than|minimum of|maximum of)\s+[^.;\n]{2,50}/gi;
  while ((match = phrases.exec(text)) !== null && found.length < 6) {
    found.push(cleanPhrase(match[0]));
  }
  const rules = /\b(in your own words|show all (?:your )?working|show your working|use a (?:calculator|dictionary)|neatly|in pencil|include (?:a )?(?:reference|sources)|cite your sources|work in pairs|work alone)\b/gi;
  while ((match = rules.exec(text)) !== null && found.length < 6) {
    found.push(match[0]);
  }
  return unique(found).slice(0, 4);
}

function findTerms(text: string): string[] {
  const tokens = text.match(/[A-Za-z][A-Za-z-]{7,}/g) ?? [];
  const counts = new Map<string, number>();
  tokens.forEach((token) => {
    const key = token.toLocaleLowerCase();
    if (COMMON_WORDS.has(key)) return;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  return [...counts.entries()]
    .filter(([, count]) => count <= 3)
    .map(([word]) => word)
    .slice(0, 2);
}


function extractNumberedQuestions(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const questions: string[] = [];
  let current: string | null = null;

  const saveCurrent = () => {
    const value = (current ?? '').trim().replace(/\s+/g, ' ');
    if (value) questions.push(value);
    current = null;
  };

  for (const line of lines) {
    const match = line.match(/^\s*(?:\d{1,2}[.)]|(?:question|q)\s*\d{1,2}[).:]?)\s*(.*?)\s*$/i);
    if (match) {
      saveCurrent();
      current = match[1];
    } else if (current !== null && line.trim()) {
      current += (current ? ' ' : '') + line.trim();
    }
  }
  saveCurrent();
  return unique(questions).slice(0, 8);
}

function buildSteps(analysis: Omit<AssignmentAnalysis, 'steps'>): string[] {
  const steps: string[] = ['Read the whole task once without writing anything. Then say out loud what you think it asks for.'];
  if (analysis.instructionWords.length) {
    steps.push(`Underline the instruction words: ${analysis.instructionWords.slice(0, 4).join(', ')}. Each one tells you what kind of thinking to do.`);
  }
  if (analysis.deliverables.length) {
    steps.push(`Write down what you must hand in or show: ${analysis.deliverables.join('; ')}.`);
  }
  if (analysis.constraints.length) {
    steps.push(`Check the rules before you start: ${analysis.constraints.join('; ')}.`);
  }
  if (analysis.taskSentences.length) {
    steps.push(`Start with one small part: “${truncate(analysis.taskSentences[0], 140)}” Write one sentence or one example — not the whole answer.`);
  }
  steps.push('Work in short blocks. After each block, stop and check what you wrote against the instructions.');
  steps.push('Read your work back, or explain it to someone. If a part is hard to explain, that is the part to look at again.');
  return steps;
}

export function analyseAssignment(raw: string): AssignmentAnalysis {
  const text = raw.trim();
  const sentences = sentencesOf(text);
  const instructionWords = INSTRUCTION_WORDS.filter((word) => new RegExp('\\b' + word + 's?\\b', 'i').test(text));
  const taskSentences = sentences
    .filter((sentence) => INSTRUCTION_WORDS.some((word) => new RegExp('\\b' + word + 's?\\b', 'i').test(sentence)))
    .slice(0, 5)
    .map((sentence) => truncate(sentence, 180));

  const focusWords = instructionWords.filter((word) => !WEAK_SUMMARY_WORDS.has(word)).slice(0, 2);
  const numberedQuestions = extractNumberedQuestions(text);
  const base = {
    title: title(text) || 'My assignment',
    summary: '',
    instructionWords,
    focusWords,
    taskSentences,
    deliverables: findDeliverables(text),
    constraints: findConstraints(text),
    quiz: [] as string[],
    terms: findTerms(text),
    words: text ? text.split(/\s+/).filter(Boolean).length : 0,
  };

  const summaryAction = focusWords.length ? focusWords.join(' and ') : 'work through the instructions';
  const summary = taskSentences.length
    ? 'This task asks you to ' + summaryAction + '. The clearest instruction is: “' + truncate(taskSentences[0], 200) + '”'
    : numberedQuestions.length
      ? 'This assignment contains ' + numberedQuestions.length + ' numbered questions. Work through them in the order given.'
      : 'Qalumo could not find a clear instruction word (for example explain, describe, calculate, or list). Read the task again and underline the verb that tells you what to do, then add it here.';

  const analysis: AssignmentAnalysis = { ...base, summary, steps: [] };

  // Use the learner's actual numbered homework questions, in their original order.
  // Never replace a numbered assignment with generic or inferred vocabulary prompts.
  if (numberedQuestions.length >= 2) {
    analysis.quiz = numberedQuestions;
  } else {
    const quiz: string[] = ['In your own words, what is this task asking you to do?'];
    if (analysis.deliverables.length) quiz.push('What exactly must you hand in or show?');
    if (analysis.constraints.length) quiz.push('Which rule or limit must you remember while working?');
    if (focusWords[0]) {
      const quizVerb = focusWords[0] === 'write' ? 'explain' : focusWords[0];
      quiz.push('How would you ' + quizVerb + ' the main idea to a friend in two sentences?');
    }
    if (analysis.terms[0]) quiz.push('What does “' + analysis.terms[0] + '” mean? Say it in your own words, then check your class notes.');
    if (quiz.length < 3) quiz.push('What is one important word or idea in this assignment, and what does it mean?');
    analysis.quiz = quiz.slice(0, 4);
  }

  analysis.steps = buildSteps(analysis);
  return analysis;
}


export type LocalQuizFeedback = {
  title: string;
  observations: string[];
  nextStep: string;
  confidenceNote: string;
};

function hasAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

// Conservative, offline feedback. It highlights evidence in the learner's own words;
// it does not assign marks or claim that an open-ended response is fully correct.
export function localQuizFeedback(assignmentText: string, question: string, answer: string): LocalQuizFeedback {
  const source = assignmentText.toLocaleLowerCase();
  const prompt = question.toLocaleLowerCase();
  const response = answer.trim().toLocaleLowerCase();
  const observations: string[] = [];

  // A definition question names its own term. Do not let a different topic elsewhere
  // in the assignment (for example, renewable energy) hijack this question's feedback.
  const quotedTerm = prompt.match(/["“']([^"”']{2,60})["”']/)?.[1]?.trim();
  const quotedTermIsRenewable = /renewable|non-renewable|nonrenewable/.test(quotedTerm ?? '');
  if (quotedTerm && !quotedTermIsRenewable) {
    const isSciencesDefinition = /^(?:the )?sciences?$/i.test(quotedTerm);
    if (isSciencesDefinition) {
      const mentionsLearningOrStudy = /\b(learn|learning|study|studying|understand|understanding|investigat|explor)\w*\b/.test(response);
      const mentionsNaturalWorld = /\b(world|nature|natural|environment|universe|living things|life)\b/.test(response);
      const mentionsScientificSubjects = /\b(science|sciences|animals|plants|living things|materials|matter|energy|earth|space|forces|substances|bodies)\b/.test(response);
      const mentionsHowThingsWork = /\b(how things work|how the world works|work|works|happen|happens|change|changes|behave|behaviour|behavior)\b/.test(response);
      const hasUsefulDefinition = mentionsLearningOrStudy && (mentionsNaturalWorld || mentionsScientificSubjects || mentionsHowThingsWork);
      const details = [
        mentionsLearningOrStudy ? 'You describe science as learning, studying or investigating.' : '',
        mentionsNaturalWorld ? 'You connect it with the natural world or living things.' : '',
        mentionsScientificSubjects ? 'You include examples of things science studies.' : '',
        mentionsHowThingsWork ? 'You mention understanding how things work or happen.' : '',
      ].filter(Boolean);
      return {
        title: hasUsefulDefinition ? 'You have described the main idea' : 'Build the definition',
        observations: [
          `This question asks you to explain “${quotedTerm}” in your own words.`,
          ...(details.length ? details : ['Start by saying that science is a way of learning about or investigating the world.']),
          'Check the meaning in your class notes and make sure your explanation answers this exact question.',
        ],
        nextStep: hasUsefulDefinition
          ? 'Good work — your explanation includes useful ideas about what science studies. Compare it with your class notes and add a specific example if your teacher expects one.'
          : 'Try again with one clear sentence explaining that science is a way of learning about or investigating the world. Add an example of something science studies if it helps.',
        confidenceNote: 'This is an offline keyword-based prompt, not a mark or a complete scientific assessment. Check your definition against your class notes.',
      };
    }
    return {
      title: 'Build the definition',
      observations: [
        `This question asks you to explain “${quotedTerm}” in your own words.`,
        'Start by saying what the word means, then add one example or describe what it includes.',
        'Check the meaning in your class notes and make sure your explanation answers this exact question.',
      ],
      nextStep: 'Try again with one clear sentence explaining the meaning of the word “' + quotedTerm + '”. Add an example if it helps.',
      confidenceNote: 'This offline prompt checks the question wording, not whether your definition is scientifically complete. Check it against your class notes.',
    };
  }

  // A general catch-all quiz question must not inherit a topic-specific
  // checker merely because that topic appears elsewhere in the assignment.
  if (/important word or idea/.test(prompt)) {
    const hasAttempt = response.length > 0;
    return {
      title: hasAttempt ? 'You have made a start' : 'Choose an idea to explain',
      observations: [
        'This question lets you choose an important word or idea from the assignment.',
        'Name the word or idea, explain what it means in your own words, and say how it connects to the task.',
      ],
      nextStep: 'Check your explanation against the assignment and your class notes. If you are unsure, choose a word from the instructions and explain what you think it means.',
      confidenceNote: 'This is an offline study prompt. It does not assess whether your chosen explanation is complete or award a mark.',
    };
  }


  // Match feedback to the actual instruction, not merely the topic mentioned.
  // This prevents an examples question being graded like a definition question.
  const asksForExamples = /\b(?:give|name|list|provide|identify|what are|which are)\b/.test(prompt)
    && /\b(?:two|2)\s+(?:(?:renewable|non[ -]?renewable)\s+)?(?:different\s+)?(?:examples?|sources?)\b|\bexamples?\b/.test(prompt);
  if (asksForExamples && /renewable/.test(prompt) && !/non[ -]?renewable/.test(prompt)) {
    const validExamples = ['sunlight', 'sun', 'solar', 'wind', 'water', 'hydro', 'hydroelectric', 'geothermal', 'biomass', 'tidal', 'wave'];
    const invalidExamples = ['coal', 'oil', 'petrol', 'diesel', 'natural gas', 'gas'];
    const foundValid = validExamples.filter((word) => new RegExp('\\b' + word + '\\b').test(response));
    const foundInvalid = invalidExamples.filter((word) => new RegExp('\\b' + word + '\\b').test(response));
    const enough = new Set(foundValid.map((word) => ['sunlight', 'sun', 'solar'].includes(word) ? 'solar' : ['water', 'hydro', 'hydroelectric'].includes(word) ? 'hydro' : word)).size >= 2;
    return {
      title: foundInvalid.length ? 'Check the energy-source categories' : enough ? 'You have given examples' : 'Add two renewable examples',
      observations: [
        foundValid.length ? 'Renewable examples recognised: ' + [...new Set(foundValid)].join(', ') + '.' : 'Choose examples such as sunlight, wind, flowing water, geothermal heat or biomass.',
        ...(foundInvalid.length ? ['These are not renewable examples: ' + [...new Set(foundInvalid)].join(', ') + '. Coal, oil and natural gas are non-renewable.'] : []),
        'This question asks for two examples; it does not require a full definition of renewable energy.',
      ],
      nextStep: enough && !foundInvalid.length
        ? 'Good — you have named at least two renewable sources. Check the spelling and categories against your class notes, then continue.'
        : 'Try again by naming two different renewable sources, for example sunlight and wind.',
      confidenceNote: 'This offline check recognises a limited list of common examples. It does not award a mark; check your class notes.',
    };
  }

  if (asksForExamples && /non[ -]?renewable/.test(prompt)) {
    const validExamples = ['coal', 'oil', 'petrol', 'diesel', 'natural gas', 'gas'];
    const invalidExamples = ['sunlight', 'sun', 'solar', 'wind', 'water', 'hydro', 'geothermal', 'biomass', 'tidal', 'wave'];
    const foundValid = validExamples.filter((word) => new RegExp('\\b' + word + '\\b').test(response));
    const foundInvalid = invalidExamples.filter((word) => new RegExp('\\b' + word + '\\b').test(response));
    const enough = new Set(foundValid.map((word) => ['petrol', 'diesel', 'oil'].includes(word) ? 'oil' : ['natural gas', 'gas'].includes(word) ? 'gas' : word)).size >= 2;
    return {
      title: foundInvalid.length ? 'Check the energy-source categories' : enough ? 'You have given examples' : 'Add two non-renewable examples',
      observations: [
        foundValid.length ? 'Non-renewable examples recognised: ' + [...new Set(foundValid)].join(', ') + '.' : 'Choose examples such as coal, oil or natural gas.',
        ...(foundInvalid.length ? ['These are renewable examples, not non-renewable: ' + [...new Set(foundInvalid)].join(', ') + '.'] : []),
        'This question asks for two examples, not a definition.',
      ],
      nextStep: enough && !foundInvalid.length
        ? 'Good — you have named at least two non-renewable sources. Check the categories against your class notes, then continue.'
        : 'Try again by naming two different non-renewable sources, for example coal and oil.',
      confidenceNote: 'This offline check recognises a limited list of common examples. It does not award a mark; check your class notes.',
    };
  }

  if (/advantage/.test(prompt) && /disadvantage/.test(prompt)) {
    const advantageClue = /\b(?:advantage|benefit|good thing|positive|cheap|reliable|low cost|less pollution|no pollution)\b/;
    const disadvantageClue = /\b(?:disadvantage|drawback|problem|negative|expensive|costly|weather|intermittent|pollution|emissions|limited|runs out)\b/;

    if (!response) {
      return {
        title: 'Your answer is blank',
        observations: ['I cannot find an answer in the response box yet.', 'Type or paste your four points into “Your answer”, then select “I’ve tried this answer”.'],
        nextStep: 'Enter one advantage and one disadvantage for renewable energy, then one advantage and one disadvantage for non-renewable energy.',
        confidenceNote: 'Qalumo checks the text currently in the answer box. It cannot check text that was not entered or pasted there.',
      };
    }

    // Accept common heading styles, including "Renewable energy — Advantage: ..."
    // rather than requiring a heading to occupy a line by itself.
    const sections: Record<'renewable' | 'nonRenewable', string[]> = {
      renewable: [],
      nonRenewable: [],
    };
    let currentSection: 'renewable' | 'nonRenewable' | null = null;
    let renewableStart = false;
    let nonRenewableStart = false;
    for (const line of response.split(/\r?\n/)) {
      const heading = line.match(/^\s*(?:#{1,6}\s*)?(?:[-*]\s*)?(?:\*{1,2})?(non[ -]?renewable|renewable)(?:\s+(?:energy|sources?))?(?:\*{1,2})?\s*(?::|[-–—])?\s*(.*)$/i);
      if (heading) {
        currentSection = /^non/i.test(heading[1]) ? 'nonRenewable' : 'renewable';
        if (currentSection === 'renewable') renewableStart = true;
        else nonRenewableStart = true;
        if (heading[2].trim()) sections[currentSection].push(heading[2].trim());
      } else if (currentSection) {
        sections[currentSection].push(line);
      }
    }
    const renewableSection = sections.renewable.join(' ').toLocaleLowerCase();
    const nonRenewableSection = sections.nonRenewable.join(' ').toLocaleLowerCase();
    const renewableAdvantage = advantageClue.test(renewableSection);
    const renewableDisadvantage = disadvantageClue.test(renewableSection.replace(/\b(?:no|less)\s+pollution\b/g, ''));
    const nonRenewableAdvantage = advantageClue.test(nonRenewableSection);
    const nonRenewableDisadvantage = disadvantageClue.test(nonRenewableSection.replace(/\b(?:no|less)\s+pollution\b/g, ''));
    const allFour = renewableStart && nonRenewableStart &&
      renewableAdvantage && renewableDisadvantage && nonRenewableAdvantage && nonRenewableDisadvantage;
    return {
      title: allFour ? 'You have covered all four parts' : 'Check each energy type separately',
      observations: [
        !renewableStart
          ? 'Add a clearly labelled renewable energy section.'
          : `Renewable energy: ${renewableAdvantage ? 'an advantage is present' : 'add one advantage'}; ${renewableDisadvantage ? 'a disadvantage is present' : 'add one disadvantage'}.`,
        !nonRenewableStart
          ? 'Add a clearly labelled non-renewable energy section.'
          : `Non-renewable energy: ${nonRenewableAdvantage ? 'an advantage is present' : 'add one advantage'}; ${nonRenewableDisadvantage ? 'a disadvantage is present' : 'add one disadvantage'}.`,
        'The checker looks for wording clues in each labelled section; it does not judge whether the science is accurate or complete.',
      ],
      nextStep: allFour
        ? 'Good — you have included all four requested parts. Check each point against your class notes.'
        : 'Use four separate points: renewable — one advantage and one disadvantage; non-renewable — one advantage and one disadvantage.',
      confidenceNote: 'This offline check looks for wording clues only. It does not award a mark or replace checking your class notes.',
    };
  }

  const asksEnergyDefinition = /\b(?:define|definition|what\s+(?:does|is)|explain\s+what|explain\s+the\s+meaning|meaning\s+of)\b/.test(prompt)
    && !/\b(?:difference|compare|contrast|advantage|disadvantage|examples?)\b/.test(prompt);

  if (asksEnergyDefinition && /non[ -]?renewable/.test(prompt)) {
    const definition = /limited|finite|cannot be replaced|not (?:easily )?replaced|takes? millions? of years|formed over millions? of years|will run out|eventually run out/.test(response);
    return {
      title: definition ? 'You have the main idea' : 'Build the definition',
      observations: [
        'This question asks what non-renewable energy means.',
        definition ? 'You mention that the source is limited, takes a very long time to form, or can run out.' : 'Explain that these sources are limited and take a very long time to form, so they cannot be replaced quickly.',
      ],
      nextStep: 'Try one clear sentence in your own words, then check it against your class notes.',
      confidenceNote: 'This is an offline keyword prompt, not a mark or a complete scientific assessment.',
    };
  }

  if (asksEnergyDefinition && /renewable/.test(prompt) && !/non[ -]?renewable/.test(prompt)) {
    const definitionResponse = response.replace(/\b(?:not|never|cannot|can't|isn't|is not|aren't|are not|does not|do not|doesn't|don't)\s+(?:be\s+|get\s+)?(?:naturally\s+)?(?:replenish\w*|replace\w*|renew\w*|restore\w*)(?:\s+by\s+nature)?/g, '');
    const definition = /naturally\s+(?:replenish|replace|renew|restore)|(?:replenish|replace|renew)\w*\s+naturally|nature\s+(?:replaces?|replenishes?|renews?)|(?:replaced|replenished|renewed)\s+by nature|will not run out|won't run out/.test(definitionResponse);
    return {
      title: definition ? 'You have the main idea' : 'Build the definition',
      observations: [
        'This question asks what renewable energy means.',
        definition ? 'You explain that nature replenishes or replaces the source.' : 'Explain that renewable sources are naturally replenished or replaced over time.',
      ],
      nextStep: 'Try one clear sentence in your own words. You can add one example, then check your definition against your class notes.',
      confidenceNote: 'This is an offline keyword prompt, not a mark or a complete scientific assessment.',
    };
  }

  const renewableTopic = /renewable|non-renewable|nonrenewable|fossil fuel|coal|solar energy|wind energy/.test(prompt)
    || (/main idea|explain.*friend/.test(prompt) && /renewable|non-renewable|nonrenewable|fossil fuel|coal|solar energy|wind energy/.test(source));

  if (renewableTopic) {
    const mentionsRenewable = /\brenewable\b/.test(response);
    const explainsRenewal = hasAny(response, [
      /naturally\s+(?:replenish|replace|renew|restore)/,
      /(?:replenish|replace|renew)\w*\s+naturally/,
      /(?:nature|natural processes?)\s+(?:replaces?|replenishes?|renews?)/,
      /(?:replaced|replenished|renewed)\s+by\s+nature/,
      /(?:keeps? being|continually)\s+(?:replaced|replenished)/,
      /will not run out|won't run out/,
    ]);
    const mentionsNonRenewable = /\bnon[ -]?renewable\b/.test(response);
    const explainsLimitedSupply = hasAny(response, [
      /finite|limited supply|cannot be replaced|not (?:easily )?replaced/,
      /takes? millions? of years|formed over millions? of years/,
      /will run out|eventually run out/,
    ]);
    const coalIsRenewable = /\bcoal\s+(?:is|are|can be called)\s+renewable\b/.test(response)
      || /\brenewable\s+coal\b/.test(response);
    const coalCorrectlyClassified = /\bcoal\b/.test(response)
      && /\b(?:not|isn't|is not|non[ -]?renewable)\b.{0,35}\bcoal\b|\bcoal\b.{0,35}\b(?:not renewable|non[ -]?renewable)\b/.test(response);
    const examples = ['sunlight', 'solar', 'wind', 'water', 'hydro', 'geothermal', 'biomass', 'coal', 'oil', 'gas'].filter((word) => new RegExp('\\b' + word + '\\b').test(response));

    if (mentionsRenewable) observations.push('You used the term “renewable”, which is relevant to this topic.');
    else observations.push('Your answer does not yet use the key idea “renewable”. Try explaining what happens to the source over time.');
    if (explainsRenewal) observations.push('You explain that renewable sources are naturally replaced or replenished. That is an important part of the meaning.');
    else observations.push('Add why a source is called renewable: it is naturally replenished or replaced.');
    if (mentionsNonRenewable && explainsLimitedSupply) observations.push('You also connect non-renewable energy with a limited supply or the very long time needed to form it.');
    else if (mentionsNonRenewable) observations.push('You mention non-renewable energy. Make the contrast clearer by explaining that these sources are limited or take a very long time to form.');
    else observations.push('The question is about the main idea, so include the contrast with non-renewable sources as well.');
    if (coalIsRenewable) observations.push('Important correction: coal is non-renewable, not renewable. It takes millions of years to form, so it cannot be replaced on a human timescale.');
    else if (coalCorrectlyClassified) observations.push('Good distinction: you identify coal as non-renewable.');
    if (examples.length) observations.push('Examples you included: ' + [...new Set(examples)].join(', ') + '. Check that each is in the correct category.');

    const sentenceCount = response.split(/[.!?]+/).filter((part) => part.trim()).length;
    if (/two sentences|2 sentences/.test(prompt) && sentenceCount !== 2) {
      observations.push('The instruction asks for two sentences; your response currently has about ' + sentenceCount + '.');
    }
    const hasKeyIdeas = explainsRenewal && (mentionsNonRenewable || explainsLimitedSupply) && !coalIsRenewable;
    const nextStep = coalIsRenewable
      ? 'Correct the coal example first: coal is non-renewable because it takes millions of years to form. Then check that your two sentences explain both categories.'
      : hasKeyIdeas
        ? 'Good work — you have included the main ideas this question is checking. Read your two sentences once more, compare them with your class notes, and choose “Next question” when you are ready.'
        : 'Try improving your explanation in two sentences: first explain how renewable sources are replenished, then contrast them with limited non-renewable sources. Use an example only if it helps make the difference clear.';
    return {
      title: coalIsRenewable ? 'One idea needs correcting' : hasKeyIdeas ? 'You have included key ideas' : 'A useful start — build the explanation',
      observations,
      nextStep,
      confidenceNote: 'This is an offline keyword-based learning prompt, not a mark or a full scientific assessment. Check the explanation against your class notes.',
    };
  }

  const words = (source.match(/[a-z]{5,}/g) ?? []).filter((word) => !COMMON_WORDS.has(word));
  const uniqueTerms = [...new Set(words)].slice(0, 12);
  const included = uniqueTerms.filter((word) => new RegExp('\b' + word + '\b').test(response));
  observations.push(included.length
    ? 'Your answer includes topic words such as ' + included.slice(0, 5).join(', ') + '. Explain what they mean rather than only naming them.'
    : 'I could not confidently match key topic words from the assignment to your answer. Re-read the task and include its most important idea in your own words.');
  observations.push('Check that you have answered the instruction word and supported your idea with a relevant reason or example.');
  return {
    title: 'Review your explanation',
    observations,
    nextStep: 'Add one clear sentence explaining the main idea, then check it against the assignment instructions and your class notes.',
    confidenceNote: 'This offline check looks for limited wording clues only. It cannot judge the full meaning or award a mark.',
  };
}

export function localHint(analysis: AssignmentAnalysis): string {
  const hint = analysis.instructionWords.map((word) => HINTS[word]).find(Boolean);
  return hint ?? DEFAULT_HINT;
}

export function deriveTitle(raw: string): string {
  return title(raw);
}
