// PageantRize persona library: what you do × who you are × your pageant style.
window.PR_PERSONA = {
  professions: [
    { id:"doctor",      label:"Doctor",            nick:"Healer",          phrase:"a doctor who heals people every day" },
    { id:"nurse",       label:"Nurse",             nick:"Caregiver Queen", phrase:"a nurse who shows up for people at their hardest moments" },
    { id:"ai",          label:"AI Engineer",       nick:"Tech Queen",      phrase:"an AI engineer building technology that serves people" },
    { id:"ailead",      label:"AI leader (Fortune 500)", nick:"AI Queen",   phrase:"an AI leader at a Fortune 500 company" },
    { id:"tech",        label:"Tech professional", nick:"Code Queen",      phrase:"a tech professional who solves problems for a living" },
    { id:"founder",     label:"Entrepreneur",      nick:"Boss Queen",      phrase:"an entrepreneur who turns ideas into something real" },
    { id:"teacher",     label:"Teacher",           nick:"Mentor Queen",    phrase:"a teacher who helps others find their voice" },
    { id:"lawyer",      label:"Lawyer",            nick:"Advocate",        phrase:"a lawyer who stands up for what’s right" },
    { id:"finance",     label:"Finance",           nick:"Money Maven",     phrase:"a finance professional who helps people build security" },
    { id:"scientist",   label:"Scientist",         nick:"Curious Mind",    phrase:"a scientist who asks better questions" },
    { id:"artist",      label:"Artist / Creative", nick:"Muse",            phrase:"a creative who turns feelings into art" },
    { id:"designer",    label:"Fashion / Designer",nick:"Style Icon",      phrase:"a designer who helps people feel beautiful in their own way" },
    { id:"fitness",     label:"Fitness / Wellness",nick:"Wellness Warrior",phrase:"a wellness coach who helps women feel strong" },
    { id:"pilot",       label:"Pilot / Travel",    nick:"Sky Queen",       phrase:"a pilot who has seen the world from above" },
    { id:"social",      label:"Social worker / NGO",nick:"Changemaker",    phrase:"a changemaker working for my community" },
    { id:"homemaker",   label:"Homemaker",         nick:"Heart of Home",   phrase:"a homemaker who holds a family together with love" },
    { id:"student",     label:"Student / Returning to work", nick:"Rising Star", phrase:"a woman writing her next chapter" }
  ],
  roles: ["Mother","Wife","Daughter","Caregiver","Community leader","Immigrant / global citizen","Comeback queen","Lifelong learner","Volunteer","Fur mom"],
  styles: [
    { id:"diva",       name:"The Diva",           tagline:"Bold, glamorous and unapologetically herself.", superpower:"Owning every room she walks into", closer:"I don’t just walk into a room — I light it up, and I want every woman to know she can too.", words:["Bold","Radiant","Fearless"], color:"#B4436C" },
    { id:"grace",      name:"The Graceful Queen", tagline:"Classic elegance, quiet strength.", superpower:"Calm under pressure", closer:"Grace isn’t softness — it’s strength that knows when to speak.", words:["Elegant","Composed","Kind"], color:"#6A3093" },
    { id:"trail",      name:"The Trailblazer",    tagline:"First through the door, holding it open for others.", superpower:"Doing what hasn’t been done", closer:"Every door I open, I hold open for the woman behind me.", words:["Brave","Driven","Visionary"], color:"#2F6B8F" },
    { id:"nurture",    name:"The Nurturer",       tagline:"Leads with heart, lifts everyone around her.", superpower:"Making people feel seen", closer:"When we lift each other, we all rise to the crown.", words:["Caring","Warm","Generous"], color:"#8A5A9E" },
    { id:"warrior",    name:"The Warrior",        tagline:"Resilient, unbreakable, rising every time.", superpower:"Turning setbacks into comebacks", closer:"Life knocked me down — and taught me exactly how to rise.", words:["Resilient","Strong","Determined"], color:"#9B2C2C" },
    { id:"philan",     name:"The Philanthropist", tagline:"Her crown is a platform for change.", superpower:"Turning compassion into action", closer:"A crown is just metal until you use it to change a life.", words:["Compassionate","Purposeful","Giving"], color:"#2F6B4F" },
    { id:"story",      name:"The Storyteller",    tagline:"Every answer is a story worth remembering.", superpower:"Connecting through stories", closer:"My story is still being written — and this stage is my next chapter.", words:["Authentic","Expressive","Memorable"], color:"#8A6A10" },
    { id:"scholar",    name:"The Scholar",        tagline:"Brilliant, curious, always learning.", superpower:"Thinking clearly under pressure", closer:"The most beautiful thing a woman can keep growing is her mind.", words:["Brilliant","Curious","Articulate"], color:"#3B4A8C" },
    { id:"icon",       name:"The Style Icon",     tagline:"Fashion is how she tells her story.", superpower:"Expressing herself through style", closer:"What I wear tells you who I am — but how I serve tells you why I’m here.", words:["Stylish","Creative","Confident"], color:"#7B3FA8" },
    { id:"ambassador", name:"The Global Ambassador", tagline:"Bridges cultures, brings the world together.", superpower:"Making everyone feel at home", closer:"I carry my roots with me — and I’d carry them proudly onto the world stage.", words:["Worldly","Open-hearted","Gracious"], color:"#1F6E6E" },
    { id:"comeback",   name:"The Comeback Queen", tagline:"Proof that it’s never too late to begin.", superpower:"Starting again, stronger", closer:"It’s never too late to rise — I’m living proof.", words:["Unstoppable","Hopeful","Brave"], color:"#B86B1E" }
  ]
};

// Story → what it made me → why it serves the crown → the line for my pageant message.
window.PR_PERSONA.crownLinks = {
  prof: {
    doctor:   ["As a woman in medicine, I worked long nights and earned trust one patient at a time.", "It made me calm under pressure and deeply empathetic.", "A queen who can stay steady in a crisis can lead real health campaigns, not just talk about them.", "I heal people for a living — with this crown, I want to help women put their own health first."],
    nurse:    ["Nursing meant showing up for people on their hardest days, often unseen.", "It made me patient, strong and full of compassion.", "The crown needs someone who knows how to care for people at scale, quietly and with dignity.", "I’ve held hands in hospital rooms — now I want to hold up the voices of caregivers."],
    ailead:   ["Rising to lead AI at a Fortune 500 company meant being the only woman at many tables — and earning my seat at every one.", "It made me a confident decision-maker who opens doors for others.", "A queen who leads technology at scale can bring real resources, partners and results to her platform.", "I lead AI for one of the world’s biggest companies — with this crown, I’ll make sure women lead the AI future too."],
    ai:       ["As a woman in AI, I was often the only woman in the room and had to prove I belonged.", "It made me resilient, fearless about being first, and fluent in the future.", "A crown with a tech mind can show millions of girls that technology needs their voice — and use AI for good.", "I build the future in code — with this crown, I’ll make sure women help write it."],
    tech:     ["In tech, I had to work twice as hard to be heard as a woman.", "It made me a problem-solver who doesn’t give up.", "The crown can use that problem-solving to make real change — practical, measurable, modern.", "I solve problems for a living — this crown lets me solve bigger ones for women."],
    founder:  ["Building something from nothing as a woman meant hearing ‘no’ many times.", "It made me bold, resourceful and willing to bet on myself.", "A founder queen turns a platform into a project — with a plan, a team and results.", "I built a business from a dream — with this crown, I’ll help other women build theirs."],
    teacher:  ["Teaching meant believing in students before they believed in themselves.", "It made me a patient communicator and a born mentor.", "A crown in a teacher’s hands becomes a classroom for the whole country.", "I’ve helped students find their voice — now I want every woman to find hers."],
    lawyer:   ["Standing up in courtrooms as a woman taught me to speak clearly and fight fair.", "It made me principled, sharp and brave.", "The crown needs a voice that knows rights and how to defend them.", "I stand up for what’s right every day — this crown gives that fight a bigger stage."],
    finance:  ["In finance, I learned that money is freedom — and many women don’t have it.", "It made me practical, disciplined and protective of women’s independence.", "A queen who understands money can teach women the security no one taught them.", "I help people build security — with this crown, I’ll help women build their own."],
    scientist:["As a woman in science, I had to keep asking questions others didn’t.", "It made me curious, precise and patient.", "The crown can inspire girls to choose science and trust evidence.", "I ask better questions for a living — I want girls to know they can too."],
    artist:   ["As a creative woman, I learned to turn feelings into something others can feel.", "It made me expressive, sensitive and brave about being seen.", "A creative queen can move hearts — and hearts move people to act.", "I turn feelings into art — with this crown, I’ll turn stories into change."],
    designer: ["Fashion taught me that how a woman feels in what she wears changes how she walks into the world.", "It made me confident and creative.", "The crown is a style statement with a message — I know how to carry both.", "I help women feel beautiful their own way — now I want them to feel powerful too."],
    fitness:  ["Wellness taught me that strength starts with how we treat ourselves.", "It made me disciplined and full of energy.", "A healthy, energetic queen leads by example for women who put themselves last.", "I help women feel strong — with this crown, I’ll remind them to put themselves first."],
    pilot:    ["Flying in a field with few women meant keeping my nerve every time.", "It made me focused, brave and calm at altitude.", "A crown needs someone who has seen the world and stays steady in turbulence.", "I’ve seen the world from above — now I want to help women rise."],
    social:   ["Working with communities showed me problems no headline captures.", "It made me grounded, humble and action-oriented.", "The crown amplifies the change I already make on the ground.", "I work for my community every day — this crown makes our voice louder."],
    homemaker:["Running a home taught me leadership no title ever gave me.", "It made me a planner, a peacemaker and a quiet powerhouse.", "The crown can honor the women whose work is invisible — and make it visible.", "I hold a family together with love — with this crown, I’ll honor every woman who does the same."],
    student:  ["Starting a new chapter as a woman takes courage — the world tells you it’s late.", "It made me humble, hungry and hopeful.", "A queen who is still growing shows women it’s never too late to begin.", "I’m writing my next chapter — I want every woman to know she can too."]
  },
  roles: {
    "Mother":     ["Motherhood changed my priorities and my strength.", "It made me patient, protective and fearless.", "A mother wears the crown for her children and everyone else’s.", "I want my children to see that a mother’s dreams matter too."],
    "Wife":       ["Marriage taught me partnership and compromise without losing myself.", "It made me balanced and loyal.", "The Mrs crown celebrates women who grow within marriage, not despite it.", "Marriage didn’t end my dreams — it gave them a partner."],
    "Daughter":   ["My parents’ sacrifices shaped my values.", "It made me grateful and rooted.", "A queen who honors where she comes from represents her people with heart.", "Everything I am began with my parents — this crown is for them too."],
    "Caregiver":  ["Caring for family taught me selfless strength.", "It made me patient and resilient.", "The crown can speak for caregivers who give everything quietly.", "I want caregivers to know they are seen."],
    "Community leader": ["Leading people in my community taught me to listen first.", "It made me a connector and a doer.", "The crown is a bigger community — I already know how to lead one.", "I bring people together — this crown lets me bring more people together."],
    "Immigrant / global citizen": ["Starting over in a new country meant building a life from zero.", "It made me adaptable and proud of my roots.", "An ambassador who lives between cultures can represent India to the world.", "I carry India with me wherever I go — I’d carry it proudly on the world stage."],
    "Comeback queen": ["Life knocked me down, and I chose to rise.", "It made me unstoppable.", "A comeback queen gives hope to every woman who is starting again.", "It’s never too late to rise — I’m living proof."],
    "Lifelong learner": ["I never stopped learning, even when life got busy.", "It made me curious and open-minded.", "A learning queen grows with her reign and inspires women to keep growing.", "The most beautiful thing a woman can keep growing is her mind."],
    "Volunteer":  ["Volunteering showed me how much a few hours can change.", "It made me generous and grounded.", "The crown multiplies the good I already do.", "Service is my crown — this title just helps me serve more."],
    "Fur mom":    ["Caring for my pet taught me unconditional love.", "It made me gentle and responsible.", "Kindness to every living being is part of a queen’s heart.", "Compassion for every life is how I lead."]
  }
};

// Favorites that tell a story about you (great for “What’s your favorite…?” questions).
window.PR_PERSONA.favorites = {
  animal: [
    ["Bengal tiger", "fierce, proud and protective of her own", "Tigress"], ["Elephant", "gentle strength that never forgets family", "Elephant Queen"],
    ["Peacock", "India’s pride, dancing in the rain", "Peacock Queen"], ["Butterfly", "proof that change can be beautiful", "Butterfly Queen"],
    ["Lioness", "the one who leads and feeds the pride", "Lioness"], ["Eagle", "flies high and sees far", "Eagle Queen"],
    ["Dolphin", "smart, playful and kind", "Dolphin Queen"], ["Owl", "quiet wisdom that sees in the dark", "Wise Owl"],
    ["Horse", "freedom and stamina", "Mustang Queen"], ["Swan", "grace on the surface, strength underneath", "Swan Queen"],
    ["Dog", "loyal love without conditions", "Loyal Queen"], ["Deer", "gentle and alert", "Graceful Doe"]
  ],
  color: [
    ["Purple", "royalty and ambition"], ["Red", "passion and courage — the red of a Bengali bride’s saree"], ["Gold", "knowing your worth"],
    ["Pink", "softness that is strength"], ["Blue", "calm and trust"], ["White", "peace and new beginnings"], ["Green", "growth"],
    ["Yellow", "joy and optimism"], ["Black", "confidence and power"], ["Orange", "energy and celebration"]
  ],
  flower: [
    ["Lotus", "it rises clean and beautiful from muddy water, and it is India’s national flower"], ["Rose", "love that comes with thorns"],
    ["Sunflower", "it always turns toward the light"], ["Jasmine", "quiet fragrance that fills a room"], ["Marigold", "celebration, festivals and home"],
    ["Orchid", "rare, elegant and stronger than it looks"], ["Lily", "renewal"], ["Rajnigandha (tuberose)", "the fragrance of Bengali weddings and new beginnings"],
    ["Hibiscus", "offered to Goddess Durga — feminine power"], ["Lavender", "calm"]
  ]
};

// Platforms rooted in what married women really face.
window.PR_PERSONA.causes = [
  ["Losing yourself after marriage (identity)", "helping women rediscover who they are beyond their roles"],
  ["Feeling invisible and unappreciated", "making the invisible work of women seen and valued"],
  ["Money of your own (financial dependence)", "financial independence for married women"],
  ["Overburdened — doing it all, alone", "sharing the load so women don’t have to do it all alone"],
  ["Coming back after a career break", "helping women return to work after a career break"],
  ["The mental load and burnout", "sharing the mental load at home"],
  ["Putting your own health last", "women’s health — from PCOS to menopause"],
  ["Postpartum depression and mental health", "mental health support for mothers"],
  ["Loneliness after moving or marriage", "ending loneliness for women who start over in a new place"],
  ["Mom guilt", "freeing mothers from guilt for having dreams"],
  ["Caring for kids and aging parents", "support for the sandwich generation of caregivers"],
  ["Body image and self-worth", "body confidence and self-worth for women at every age"],
  ["Body confidence after children", "body confidence for women after motherhood"],
  ["“It’s too late for me” (age)", "showing women it’s never too late to begin"],
  ["Abuse and control at home", "supporting survivors of domestic abuse"],
  ["A say in family decisions", "equal decision-making for women at home"]
];
