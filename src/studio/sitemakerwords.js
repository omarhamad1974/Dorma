/* ================= DA VINCI · A WHOLE WEBSITE: THE WORDS (pure) =================
   Ready words in English and Arabic for the sites sitemaker.js makes. They say what a kind of work is, never a client,
   a result or a number. Names, descriptions, figures and values always come from the site itself and the brief.
   OBJECTS: what each agency 3D object says when it is part of a story (stop) and the points to tap on it (tour).
   `at` = where the point stands on the model and which way it faces (modelsections.js pointAt). */
const T = (en, ar) => ({ en, ar });
const pt = (en, ar, ten, tar, at) => ({ title: T(en, ar), text: T(ten, tar), at });

export const OBJECTS = {
  'agency-pencil': { stop: [T('It starts with a line.', 'تبدأ بخط.'), T('We draw the idea until it says what you mean.', 'نرسم الفكرة حتى تعبّر عمّا تقصده.')], points: [
    pt('The mark', 'الشعار', 'A logo that still reads when it is small.', 'شعار يبقى واضحاً حتى بحجم صغير.', [-0.37, -0.82, 0.02, 0, 0, 1]),
    pt('Colours and letters', 'الألوان والخطوط', 'Chosen once, written down, then used everywhere.', 'نختارها مرة واحدة ونوثّقها ثم نستخدمها في كل مكان.', [0.107, 0.079, 0.081, 0.545, -0.242, 0.803]),
    pt('What we rub out', 'ما نمحوه', 'Good design is mostly what you take away.', 'التصميم الجيد هو ما نحذفه أكثر مما نضيفه.', [0.33, 0.76, 0.12, 0, 0, 1])] },
  'agency-speech-bubble': { stop: [T('It finds its words.', 'تجد كلماتها.'), T('A headline, a line under it, and what to do next.', 'عنوان، وسطر تحته، وخطوة تالية.')], points: [
    pt('The headline', 'العنوان', 'One line that makes people stop.', 'سطر واحد يجعل الناس يتوقفون.', [-0.155, 0.15, 0.237, 0, 0, 1]),
    pt('The supporting line', 'السطر الداعم', 'A little detail, and no more than needed.', 'تفاصيل قليلة، بقدر الحاجة فقط.', [0.476, -0.534, -0.085, -0.139, 0, 0.99]),
    pt('The next step', 'الخطوة التالية', 'Words that tell people what to do now.', 'كلمات تخبر الناس بما يفعلونه الآن.', [0.772, 0.715, 0.315, -0.237, -0.05, 0.97])] },
  'agency-camera': { stop: [T('Then it gets a face.', 'ثم يصبح لها وجه.'), T('Photos and video planned around that one idea.', 'صور وفيديو مبنية على الفكرة نفسها.')], points: [
    pt('The shot list', 'قائمة اللقطات', 'Every picture is planned before the day.', 'نخطط لكل صورة قبل يوم التصوير.', [0.011, -0.096, 0.434, 0.063, 0.046, 0.997]),
    pt('The light', 'الإضاءة', 'Set for the product, not for the room.', 'نضبطها للمنتج لا للمكان.', [-0.007, 0.543, 0.05, 0, 0.183, 0.983]),
    pt('The edit', 'المعالجة', 'Photos and cuts matched to your brand.', 'صور ولقطات تتوافق مع علامتك.', [-0.66, 0.6, 0, 0, 0.7, 0.7])] },
  'agency-laptop': { stop: [T('It gets an address.', 'يصبح لها عنوان.'), T('A website that is easy to find your way around.', 'موقع يسهل على الزائر التنقل فيه.')], points: [
    pt('The first click', 'النقرة الأولى', 'Visitors know where they are at once.', 'يعرف الزائر أين هو من اللحظة الأولى.', [-0.282, 0.235, -0.53, 0, 0.242, 0.97]),
    pt('The path', 'المسار', 'Wireframes and prototypes before anything is built.', 'مخططات ونماذج أولية قبل بدء التنفيذ.', [0.033, -0.485, 0.061, -0.165, 0.537, 0.828]),
    pt('On a phone too', 'وعلى الهاتف أيضاً', 'Every screen is tested on mobile devices.', 'نختبر كل شاشة على أجهزة الهاتف.', [0.104, -0.516, 0.66, 0.007, 0.116, 0.993])] },
  'agency-phone': { stop: [T('It lands in their hands.', 'تصل إلى أيديهم.'), T('On the screens your customers look at every day.', 'على الشاشات التي ينظر إليها عملاؤك كل يوم.')], points: [
    pt('The content', 'المحتوى', 'Posts and videos planned around one goal.', 'منشورات وفيديوهات مبنية على هدف واحد.', [0.001, 0.158, -0.047, 0, 0, 1]),
    pt('The audience', 'الجمهور', 'The right people, on the channels they use.', 'الناس المناسبون على القنوات التي يستخدمونها.', [0.705, 0.578, 0.19, -0.238, -0.042, 0.97]),
    pt('The follow-up', 'المتابعة', 'We watch how it does, then adjust.', 'نتابع الأداء ثم نعدّل الخطة.', [-0.583, -0.362, 0.184, 0.274, -0.029, 0.961])] },
  'agency-clapperboard': { stop: [T('It learns to move.', 'تتعلم الحركة.'), T('Footage cut until it flows, with titles that move.', 'لقطات نرتّبها حتى تنساب، وعناوين متحركة.')], points: [
    pt('The cut', 'المونتاج', 'Raw footage, edited until it flows.', 'لقطات خام نرتّبها حتى تنساب.', [-0.07, 0.65, 0.06, 0, 0, 1]),
    pt('The motion', 'الحركة', 'Graphics that explain what a camera can not.', 'رسوم متحركة تشرح ما لا تصوّره الكاميرا.', [0.091, 0.177, 0.05, 0, 0, 1]),
    pt('The titles', 'العناوين', 'Animated titles and clear captions.', 'عناوين متحركة ونصوص واضحة.', [0.091, -0.457, 0.047, 0, 0, 1])] },
  'agency-megaphone': { stop: [T('Then everyone hears it.', 'ثم يسمعها الجميع.'), T('One message, on every channel that fits.', 'رسالة واحدة على كل قناة مناسبة.')], points: [
    pt('The goal', 'الهدف', 'What should change when people hear you?', 'ما الذي يتغيّر حين يسمعك الناس؟', [-0.79, -0.209, 0.052, -0.201, 0.155, 0.967]),
    pt('The audience', 'الجمهور', 'Who should be listening, and where they are.', 'من يجب أن يسمعك، وأين تجده.', [0.195, -0.316, -0.249, 0.4, 0.742, 0.538])] },
  'agency-magnifier': { stop: [T('And people can find it.', 'ويجدها من يبحث عنها.'), T('Clear titles and pages that answer the question.', 'عناوين واضحة وصفحات تجيب عن السؤال.')], points: [
    pt('The search', 'البحث', 'Page titles that match what people type.', 'عناوين صفحات تطابق ما يكتبه الناس.', [0.066, 0.65, 0.306, 0, 0.061, 0.998]),
    pt('The answer', 'الإجابة', 'Content that answers the question directly.', 'محتوى يجيب عن السؤال مباشرة.', [0.379, -0.029, 0.306, 0.046, -0.041, 0.998]),
    pt('The links', 'الروابط', 'Paths inside the site that lead visitors on.', 'مسارات داخل الموقع تقود الزائر إلى ما يهمه.', [0.818, -0.562, 0.329, 0.826, 0.427, 0.367])] },
  'agency-light-bulb': { stop: [T('It starts with a thought.', 'تبدأ بفكرة.'), T('We look for the one idea worth building on.', 'نبحث عن الفكرة التي تستحق أن نبني عليها.')], points: [
    pt('The question', 'السؤال', 'What do you want people to understand?', 'ما الذي تريد أن يفهمه الناس؟', [-0.149, -0.615, 0.187, 0, 0, 1]),
    pt('The idea', 'الفكرة', 'One clear thought that everything else follows.', 'فكرة واضحة يتبعها كل شيء آخر.', [0.0, 0.081, 0.433, 0, 0, 1]),
    pt('Where it can go', 'إلى أين تصل', 'The same idea, ready for print, screen and street.', 'الفكرة نفسها، جاهزة للطباعة والشاشة والشارع.', [0.454, 0.587, 0.03, 0, 0, 1])] },
  'agency-ring-light': { stop: [T('We film it up close.', 'نصوّرها عن قرب.'), T('Short videos and pictures made for the phone.', 'فيديوهات قصيرة وصور معدّة للهاتف.')], points: [
    pt('The light', 'الإضاءة', 'Soft and even, so the subject stands out.', 'ناعمة ومتوازنة ليبرز الموضوع.', [-0.346, 0.617, -0.031, 0, 0, 1]),
    pt('The frame', 'الكادر', 'Upright, the way people hold their phones.', 'بالطول، كما يمسك الناس هواتفهم.', [-0.011, 0.351, -0.062, 0, 0, 1]),
    pt('The set', 'موقع التصوير', 'A tripod, a light and a phone.', 'حامل وإضاءة وهاتف.', [-0.011, -0.356, -0.062, 0, 0, 1])] },
  'agency-microphone': { stop: [T('It finds its voice.', 'تجد صوتها.'), T('A script read by a voice that suits it.', 'نص يقرؤه صوت يناسبه.')], points: [
    pt('The voice', 'الصوت', 'Chosen to match who you are talking to.', 'نختاره بما يناسب من تخاطبهم.', [-0.008, 0.386, 0.221, 0, 0, 1]),
    pt('The script', 'النص', 'Written to be heard, not read.', 'مكتوب ليُسمع لا ليُقرأ.', [-0.122, -0.074, 0.237, 0, 0, 1]),
    pt('The sound', 'المؤثرات', 'Music and effects that leave room for the words.', 'موسيقى ومؤثرات تترك مساحة للكلمات.', [0.441, 0.307, 0.022, 0, 0, 1])] },
  'agency-video-editor': { stop: [T('It comes together in the edit.', 'تكتمل في المونتاج.'), T('Clips, sound and titles, cut until they flow.', 'لقطات وصوت وعناوين نرتّبها حتى تنساب.')], points: [
    pt('The cut', 'المونتاج', 'Every clip in its place, and nothing extra.', 'كل لقطة في مكانها ولا شيء زائد.', [-0.596, -0.644, 0.36, 0, 0.7, 0.71]),
    pt('The look', 'الألوان', 'Colours and titles that match your brand.', 'ألوان وعناوين تتوافق مع علامتك.', [-0.229, 0.241, -0.254, 0, 0, 1]),
    pt('The versions', 'النسخ', 'Wide, square and upright, from the same film.', 'عرضي ومربع وطولي من الفيلم نفسه.', [0.71, 0.547, -0.089, 0, 0, 1])] },
  'agency-post-calendar': { stop: [T('It gets a date.', 'يصبح لها موعد.'), T('A month of posts, planned before it starts.', 'منشورات شهر كامل نخطط لها قبل أن يبدأ.')], points: [
    pt('The plan', 'الخطة', 'What goes out, on which day and why.', 'ماذا ننشر، وفي أي يوم، ولماذا.', [-0.526, 0.559, 0.137, 0, 0.17, 0.98]),
    pt('The mix', 'التنويع', 'Pictures, videos and questions, in turn.', 'صور وفيديوهات وأسئلة بالتناوب.', [-0.35, 0.202, 0.295, 0, 0.17, 0.98]),
    pt('The follow-up', 'المتابعة', 'We see what people liked, then plan the next month.', 'نرى ما أعجب الناس ثم نخطط للشهر التالي.', [0.35, -0.444, 0.394, 0, 0.17, 0.98])] },
  'agency-post-cards': { stop: [T('It becomes a post.', 'تصبح منشوراً.'), T('A picture, a line under it and a reason to stop.', 'صورة، وسطر تحتها، وسبب للتوقف عندها.')], points: [
    pt('The picture', 'الصورة', 'Made to be understood at a glance.', 'تُفهم من النظرة الأولى.', [0.0, 0.285, 0.114, 0, 0, 1]),
    pt('The caption', 'النص المرافق', 'A few words in your own tone.', 'كلمات قليلة بأسلوبك.', [0.063, -0.511, 0.13, 0, 0, 1]),
    pt('The replies', 'الردود', 'Comments and messages are part of the work.', 'التعليقات والرسائل جزء من العمل.', [0.59, 0.59, 0.314, -0.14, 0, 0.99])] },
};
/** The order in which the objects tell the story of an idea. */
export const STORY = ['light-bulb', 'pencil', 'speech-bubble', 'camera', 'ring-light', 'microphone', 'video-editor', 'clapperboard', 'laptop', 'post-cards', 'post-calendar', 'phone', 'magnifier', 'megaphone'].map((x) => 'agency-' + x);

/* the words of the pages: creative = the services are the agency's kind, plain = any other business */
const BANK = {
  creative: {
    dots: [[T('IDEA', 'فكرة'), T('Everything we make was once this small', 'كل ما نصنعه بدأ بهذا الحجم')], [T('HELLO', 'أهلاً'), T('That is all good advertising says', 'هذا كل ما يقوله الإعلان الجيد')]],
    giant: [T('Be heard', 'ليصل صوتك'), T('Say it big', 'قلها بصوت عالٍ')],
    room: [T('Pick one up. Turn it around.', 'اختر واحداً. وأدره.'), T('Our tools are on the table', 'أدواتنا على الطاولة')],
    open: [T('Something worth looking at', 'شيء يستحق النظر'), T('Made to be remembered', 'صُنعت لتبقى في الذاكرة')],
    services: [T('What do you need to say?', 'ماذا تريد أن تقول؟'), T('Start anywhere', 'ابدأ من حيث تشاء'), T('One idea, all the ways to show it', 'فكرة واحدة وكل طرق عرضها')],
    all: T('Everything we do', 'كل ما نقدّمه'),
    steps: [T('How an idea gets out of the room', 'كيف تخرج الفكرة من الغرفة'), [
      [T('You tell us', 'تخبرنا'), T('What you sell, who it is for, what should change.', 'ماذا تبيع، ولمن، وما الذي يجب أن يتغيّر.')],
      [T('We draw it', 'نرسمها'), T('A few directions. You pick the one that feels right.', 'عدة اتجاهات، وتختار الأقرب إليك.')],
      [T('We make it', 'ننفّذها'), T('Words, pictures, video, screens: all from the same idea.', 'كلمات وصور وفيديو وشاشات، كلها من الفكرة نفسها.')],
      [T('It goes out', 'تخرج للناس'), T('We put it where your people are, and watch how it does.', 'نضعها حيث يوجد جمهورك ونتابع أداءها.')]]],
    ask: [T('What should people remember?', 'ماذا تريد أن يتذكر الناس؟'), T('Tell us the half-finished version', 'أخبرنا بالفكرة قبل أن تكتمل')],
    askText: T('One line is enough to start. We come back with questions.', 'يكفي سطر واحد للبدء. ونعود إليك بأسئلتنا.'),
    svcAsk: T('Have something in mind?', 'هل لديك فكرة؟'), others: T('It works better with', 'وتكتمل مع'), work: T('Made here', 'من أعمالنا'),
    about: T('We make the part people keep', 'نصنع الجزء الذي يبقى مع الناس'), values: T('What we work by', 'ما نعمل به'),
  },
  plain: {
    dots: [[T('HELLO', 'أهلاً'), T('Good to see you here', 'سعداء بوجودك هنا')]],
    giant: [T('Take a look', 'ألقِ نظرة'), T('Look closer', 'اقترب أكثر')],
    room: [T('Pick one up. Turn it around.', 'اختر واحداً. وأدره.')],
    open: [T('Have a look around', 'خذ جولة'), T('Good to see you here', 'سعداء بوجودك هنا')],
    services: [T('What do you need?', 'ماذا تحتاج؟'), T('Start here', 'ابدأ من هنا')],
    all: T('Everything we do', 'كل ما نقدّمه'),
    steps: [T('How it works', 'كيف نعمل'), [[T('You tell us', 'تخبرنا'), T('What you need and when you need it.', 'ماذا تحتاج ومتى تحتاجه.')], [T('We plan it', 'نخطط'), T('You see what you will get before we start.', 'ترى ما ستحصل عليه قبل أن نبدأ.')], [T('We do it', 'ننفّذ'), T('And keep you posted along the way.', 'ونبقيك على اطلاع في كل خطوة.')]]],
    ask: [T('What can we do for you?', 'كيف نساعدك؟')], askText: T('One line is enough to start.', 'يكفي سطر واحد للبدء.'),
    svcAsk: T('Is this what you need?', 'هل هذا ما تحتاجه؟'), others: T('Goes well with', 'ويناسبه أيضاً'), work: T('Our work', 'من أعمالنا'),
    about: T('Who we are', 'من نحن'), values: T('What we work by', 'ما نعمل به'),
  },
};
export const words = (creative) => (creative ? BANK.creative : BANK.plain);
export const UI = {
  start: T('Start a project', 'ابدأ مشروعك'), wa: T('WhatsApp us', 'راسلنا على واتساب'), call: T('Call us', 'اتصل بنا'), see: T('See what we do', 'شاهد ما نقدّمه'), more: T('Look closer', 'اقترب أكثر'),
  home: T('Home', 'الرئيسية'), services: T('Services', 'خدماتنا'), work: T('Work', 'أعمالنا'), about: T('About', 'من نحن'), logos: T('Some of the names we work for', 'بعض من نعمل معهم'),
  includes: T('What it includes', 'ما الذي تشمله'),
  tap: T('Tap a point to look closer.', 'اضغط على نقطة لتقترب.'), find: T('Come and see us', 'زرنا'),
};
