// The words that send a message to a person. Plain lists, so the studio can read and edit them.
// Groups follow the PAR-Q+ (the screening form gyms use before exercise),
// plus pregnancy and the spine, because they matter most in pilates.
// A star means "any ending": "herniat*" matches herniated and herniation.

/** One of these is enough: the message is about health. */
export const HEALTH_WORDS = {
  general: [
    "health", "healty", "helth", "medical", "injur*", "pain", "pains", "painful", "hurt", "hurts", "hurting", "ache*", "aching",
    "sore", "swollen", "swelling", "numb", "numbness", "tingling", "inflam*", "chronic", "diagnos*", "doctor", "gp", "physio*",
    "physical therap*", "chiropract*", "osteopath*", "rehab*", "surger*", "surgeon", "an operation", "my operation", "operated", "medicat*", "medicine",
    "illness", "disease", "disabilit*", "disabled", "wheelchair",
  ],
  pregnancy: [
    "pregnan*", "pregnent", "trimester", "prenatal", "antenatal", "postnatal", "postpartum", "gave birth", "given birth", "giving birth",
    "had a baby", "having a baby", "expecting a baby", "c section", "caesarean", "cesarean", "miscarriage", "breastfeeding", "diastasis",
    "pelvic floor",
  ],
  spine: [
    "scolio*", "skolio*", "kypho*", "lordosis", "spine", "spinal", "vertebra*", "spondyl*", "stenosis", "sciatic*", "herniat*", "hernia",
    "disc", "discs", "disk", "disks", "pinched nerve", "trapped nerve", "whiplash",
  ],
  bonesAndJoints: [
    "arthrit*", "osteop*", "osteoarthritis", "hypermobil*", "ehlers danlos", "fractur*", "sprain*", "dislocat*", "tendon*", "tendin*",
    "bursitis", "meniscus", "acl", "rotator cuff", "frozen shoulder", "plantar fasciitis", "carpal tunnel", "hip replacement", "knee replacement",
  ],
  heartAndBreathing: [
    "blood pressure", "hypertension", "heart condition", "heart disease", "heart problem*", "heart attack", "pacemaker", "stroke",
    "chest pain", "asthma*", "copd", "breathless", "short of breath", "dizz*", "vertigo", "faint", "fainted", "fainting",
  ],
  otherConditions: [
    "diabet*", "epilep*", "seizure*", "migraine*", "cancer", "chemo*", "tumor", "tumour", "multiple sclerosis", "parkinson*",
    "fibromyalgia", "endometriosis", "lupus", "autoimmune", "glaucoma", "osteoma", "depress*", "anxiety", "panic attack*", "ptsd",
    "eating disorder", "anorexi*", "bulimi*",
  ],
};

/** A body part alone is not a health message. Together with a trouble word, it is. */
export const BODY_PARTS = [
  "leg", "legs", "knee", "knees", "hip", "hips", "ankle*", "foot", "feet", "neck", "shoulder*", "back", "arm", "arms", "elbow*",
  "wrist*", "hand", "hands", "joint*", "muscle*", "hamstring*", "pelvis", "rib", "ribs", "chest", "stomach", "belly", "head",
];
export const TROUBLE_WORDS = [
  "problem*", "issue*", "trouble", "bad", "weak*", "stiff*", "tight*", "broken", "broke", "torn", "pulled", "limited", "can t move",
  "cannot move", "went out", "gives out", "locked", "condition",
];

/** Not health on their own, but a person should choose the class: work, posture, stress, age. */
export const ADVICE_WORDS = [
  "desk", "sitting", "sit all day", "office job", "work from home", "posture", "stress*", "burnout", "sleep", "insomnia", "tired",
  "fatigue", "menopaus*", "overweight", "weight", "senior*", "elderly", "years old", "recommend*", "suggest*", "suitable", "safe",
  "right for me", "good for me", "which class", "what class", "best class",
];
