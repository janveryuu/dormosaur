/**
 * Dormosaur Help content. Every fact here is checked against the Android app in mobile/.
 * Inline syntax in strings: **bold** for UI labels, [text](/docs/slug) for links.
 */

export type Block =
  | { h2: string }
  | { p: string }
  | { steps: string[] }
  | { list: string[] }
  | { callout: 'note' | 'tip' | 'warn'; title: string; body: string }
  | { cards: { slug: string; blurb: string }[] }
  | { contact: true }

export type DocPage = {
  slug: string
  title: string
  description: string
  group: string
  body: Block[]
  next?: string[]
}

export const GROUPS = ['Start here', 'Your day', 'Dorm kitchen', 'Dormo', 'On your phone', 'Account & data', 'Help'] as const

export const pages: DocPage[] = [
  // ─── Start here ────────────────────────────────────────────────────────
  {
    slug: '',
    title: 'Dormosaur Help',
    group: 'Start here',
    description: 'Install Dormosaur, import your schedule, and get help with class alarms, tasks, and meal planning.',
    body: [
      { p: 'Dormosaur keeps your class schedule, class alarms, deadlines, and dorm meals together. Use the Android app, or the web app on iPhone, iPad, and computers. Scan the timetable you already have, check every class, and let Dormo handle the reminders.' },
      { p: 'These guides explain the app in short, task-focused steps. Labels in **bold** match what you see on screen.' },
      { h2: 'Start here' },
      { cards: [
        { slug: 'getting-started', blurb: 'The shortest path from install to a working week.' },
        { slug: 'install', blurb: 'Install the Android app, or open the web app on iPhone or a computer.' },
        { slug: 'import', blurb: 'Scan a screenshot, photo, PDF, or pasted text.' },
      ] },
      { h2: 'Find the right guide' },
      { list: [
        '**Your day** covers [Today](/docs/today), [Schedule](/docs/schedule), [classes](/docs/classes), [class alarms](/docs/alarms), and [tasks](/docs/tasks).',
        '**Dorm kitchen** covers [recipes](/docs/recipes), the [meal plan, and the grocery list](/docs/meal-plan).',
        '**Dormo** explains [Ask Dormo](/docs/ask-dormo), the assistant that knows your week.',
        '**On your phone** covers the [schedule wallpaper and widgets](/docs/wallpaper-widgets).',
        '**Account & data** explains [sign-in](/docs/account), [settings](/docs/settings), [permissions](/docs/permissions), and [privacy](/docs/privacy).',
        '**Help** has the [FAQ](/docs/faq), [troubleshooting](/docs/troubleshooting), and [how to reach us](/docs/contact).',
      ] },
      { h2: 'App map' },
      { p: 'The tab bar has **Today**, **Schedule**, **Kitchen**, and **Settings**, plus a separate **+** button. Use **+** to scan your schedule, paste text, import a file, add a class by hand, add a task, or scan a syllabus.' },
      { p: 'The last tab, **Settings**, also has **Class alarms**, **Scan a schedule**, and **Schedule wallpaper**.' },
      { callout: 'note', title: 'Free download and optional Pro', body: 'Dormosaur is free to download and has no ads. Free accounts get 3 AI schedule scans and 3 syllabus scans. Dormosaur Pro includes unlimited scans. See the [FAQ](/docs/faq#is-dormosaur-free) for what each plan includes.' },
    ],
    next: ['getting-started'],
  },
  {
    slug: 'getting-started',
    title: 'Getting started',
    group: 'Start here',
    description: 'Install Dormosaur, set up your account, and import your first class schedule.',
    body: [
      { p: 'You can go from install to a full week with alarms in about five minutes. You need your class schedule as a screenshot, photo, PDF, or text.' },
      { h2: 'Set up in five steps' },
      { steps: [
        '[Install the APK](/docs/install) on your Android phone and open **Dormosaur**. On iPhone or a computer, open [app.dormosaur.xyz](https://app.dormosaur.xyz).',
        'Tap **Let’s get started!** to create an account, or **Log in** if you already have one. You can use email or **Continue with Google**.',
        'Answer three quick questions: your first name, where you study, and whether you live in a dorm.',
        'On **Today**, tap **Scan your schedule** and choose a screenshot, PDF, photo, or pasted text.',
        'Check every class on the review screen, fix anything marked **Time missing** or **Day missing**, then save.',
      ] },
      { p: 'Your classes now appear on **Today** and **Schedule**, and each class gets an alarm automatically.' },
      { callout: 'tip', title: 'Use a PDF if you have one', body: 'If your school portal lets you download the schedule as a PDF, use that. A screenshot of the portal is the next best option.' },
      { h2: 'Allow notifications' },
      { p: 'Android asks for notification permission the first time Dormosaur sets your alarms. Allow it, or class alarms cannot ring. You can change this later in Android settings. See [Permissions](/docs/permissions).' },
      { h2: 'What to try next' },
      { list: [
        'Pick how early each alarm rings in [Class alarms](/docs/alarms).',
        'Add your first deadline in [Tasks](/docs/tasks), or scan a syllabus.',
        'Plan a few cheap meals in the [Kitchen](/docs/recipes).',
      ] },
    ],
    next: ['install', 'import'],
  },
  {
    slug: 'install',
    title: 'Install Dormosaur',
    group: 'Start here',
    description: 'Install the APK on Android 8 or later, or use the web app on iPhone, iPad, or a computer.',
    body: [
      { p: 'Dormosaur is shipped directly as an Android APK while store listings are prepared. The APK on the website is the same signed build we use ourselves.' },
      { h2: 'Requirements' },
      { list: ['An Android phone running Android 8 or later.', 'An internet connection for sign-in and scanning.'] },
      { h2: 'Install on Android' },
      { steps: [
        'Open [dormosaur.xyz](/) on your phone and tap **Download the app**.',
        'When the download finishes, tap the notification or open the file from **Downloads**.',
        'If Android asks, allow your browser to **Install unknown apps**. Android shows this once per browser.',
        'Tap **Install**, then **Open**.',
      ] },
      { callout: 'warn', title: 'Only install from the official site', body: 'Download the APK only from the Dormosaur website. A copy from a group chat or file-sharing site may be modified.' },
      { h2: 'Update to a new version' },
      { p: 'When a new version is ready, Dormosaur shows **Update available** in the app. Tap **Download update**, then install it over the existing app. You can also download the newer APK from the website at any time. Your data stays, because it is stored with your account.' },
      { p: 'Each download shows its **SHA-256** checksum on the website, so you can confirm the file was not changed.' },
      { h2: 'iPhone and iPad' },
      { p: 'There is no iPhone app to download yet. Use the web app instead.' },
      { steps: [
        'Open [app.dormosaur.xyz](https://app.dormosaur.xyz) in Safari.',
        'Tap **Share**, then **Add to Home Screen**.',
        'Open Dormosaur from your Home Screen and sign in.',
      ] },
      { p: 'Opened from the Home Screen, it runs full screen and can send class alarms on iOS 16.4 or later.' },
      { h2: 'Computer' },
      { p: 'Open [app.dormosaur.xyz](https://app.dormosaur.xyz) in Chrome, Safari, or any browser and sign in. There is nothing to install.' },
      { callout: 'note', title: 'One account everywhere', body: 'Your account syncs, so you can switch between phone and browser anytime. Schedule wallpapers need the Android app.' },
    ],
    next: ['getting-started', 'import'],
  },
  {
    slug: 'import',
    title: 'Import your schedule',
    group: 'Start here',
    description: 'Import a screenshot, photo, PDF, or pasted timetable. Check each class before saving.',
    body: [
      { p: 'The **Schedule scanner** reads subjects, codes, rooms, instructors, days, and times, then lays out your week. Nothing is saved until you confirm it.' },
      { p: 'Open the scanner from **Scan your schedule** on Today, from **Scan schedule** on an empty Schedule tab, from **+ ▸ Scan your schedule**, or from **Settings ▸ Scan a schedule**.' },
      { h2: 'Choose a source' },
      { list: [
        '**Choose screenshot**: best for portal schedules.',
        '**Import PDF or file**: an exact read of portal PDFs.',
        '**Take a photo**: hold the phone level over the printed page.',
        '**Paste text**: lists like `MATH 101 MWF 8:30-9:50`.',
      ] },
      { callout: 'tip', title: 'Use the original layout', body: 'Use the original PDF or a screenshot. Text copied from a timetable loses its columns, so days and times have to be guessed.' },
      { h2: 'Limits' },
      { list: [
        'A PDF can be up to 3 MB. If yours is bigger, export only the schedule page.',
        'Large photos are resized automatically so small portal text stays readable and uploads stay fast.',
        'Scanning needs an internet connection.',
      ] },
      { h2: 'Review what was found' },
      { p: 'Dormo shows each class it found. Classes it is unsure about come first, under **Check these**.' },
      { steps: [
        'Tap any class to edit its name, code, room, days, or times.',
        'Fix every class marked **Time missing** or **Day missing**. Incomplete classes cannot be saved.',
        'Untick classes you do not want.',
        'Save. Each saved class gets a class alarm automatically.',
      ] },
      { p: 'Scanning the same schedule twice will not create duplicates. If every class is already saved, Dormo tells you so.' },
      { h2: 'Add classes by hand' },
      { p: 'Choose **+ ▸ Type it in** when you have only a few classes or the source is hard to read. See [Classes](/docs/classes).' },
    ],
    next: ['schedule', 'classes'],
  },

  // ─── Your day ──────────────────────────────────────────────────────────
  {
    slug: 'today',
    title: 'Today',
    group: 'Your day',
    description: 'Check what class is on now, how soon the next one starts, and which tasks are due soon.',
    body: [
      { p: '**Today** is the first tab. It answers one question: what do I need to do next?' },
      { h2: 'What you see' },
      { list: [
        'A countdown card for the class **Happening now** or **Up next**, with its room.',
        'The rest of today’s classes in order. Tap one to open it.',
        '**Due soon**: your nearest deadlines. Tap **All tasks** to open Tasks.',
        'A meal idea from the Kitchen when you have one planned.',
      ] },
      { h2: 'Empty days' },
      { p: 'With no classes saved, Today shows **Add your schedule**. Tap **Scan your schedule** to start. On a day without classes, you see **Free day**. When the last class ends, Today shows **Classes done for today**.' },
      { h2: 'Shortcuts' },
      { list: ['Your avatar opens [Settings](/docs/settings).', 'The alarm button opens [Class alarms](/docs/alarms).', 'The Dormo button opens [Ask Dormo](/docs/ask-dormo).'] },
    ],
    next: ['schedule', 'tasks'],
  },
  {
    slug: 'schedule',
    title: 'Schedule',
    group: 'Your day',
    description: 'Switch between Week and Day views, find a class, or update its details.',
    body: [
      { p: 'The **Schedule** tab shows every saved class, coloured by subject.' },
      { h2: 'Week and Day views' },
      { p: 'Switch between **Week** and **Day** at the top. Week shows your whole timetable at a glance. Day shows one day as a list, which is easier to read on a small screen.' },
      { h2: 'Search' },
      { p: 'Use **Search classes, rooms, instructors** to find a class fast, for example a room before an exam.' },
      { h2: 'Edit a class' },
      { p: 'Tap any class to open it. See [Classes](/docs/classes).' },
      { callout: 'tip', title: 'Put your week on your Lock Screen', body: 'Tap **Home screen widgets** on Schedule to preview widgets and make a [schedule wallpaper](/docs/wallpaper-widgets).' },
    ],
    next: ['classes', 'wallpaper-widgets'],
  },
  {
    slug: 'classes',
    title: 'Classes',
    group: 'Your day',
    description: 'Add, edit, or remove classes in your schedule.',
    body: [
      { h2: 'Add a class' },
      { steps: [
        'Tap **+** and choose **Type it in**.',
        'Enter the subject, course code, and room. For example: Calculus I, MATH 101, Sci 204.',
        'Choose the **Days** and the start and end time.',
        'Pick a **Color** and save.',
      ] },
      { p: 'Dormo creates a class alarm for the new class automatically.' },
      { h2: 'Edit a class' },
      { p: 'Tap the class on Today or Schedule. Change any field, then save. Its alarm follows the new days and time.' },
      { h2: 'Delete a class' },
      { p: 'Open the class and tap **Delete class**. Dormo asks you to confirm, then removes the class and its alarm.' },
    ],
    next: ['alarms'],
  },
  {
    slug: 'alarms',
    title: 'Class alarms',
    group: 'Your day',
    description: 'Get class alarms even without a connection. Learn how to change the timing or turn an alarm off.',
    body: [
      { p: '**Class alarms** ring before every class, even offline. Each class gets an alarm automatically when you add it.' },
      { p: 'Open **Class alarms** from **Alarms** on Today or from **Settings ▸ Class alarms**. The card at the top shows when your phone rings next.' },
      { h2: 'Change when an alarm rings' },
      { steps: ['Tap **15 min before** on the class.', 'Free accounts ring **15 min** before class; **Dormosaur Pro** unlocks **30 min** and **60 min** lead times.'] },
      { p: 'The big time on each row shows exactly when it will ring.' },
      { h2: 'Turn an alarm off' },
      { p: 'Use the switch next to the class, or the one beside **Every class** to turn them all off. Your classes stay on your schedule.' },
      { callout: 'note', title: 'Why alarms work offline', body: 'Dormosaur schedules alarms on your phone as Android notifications, so they ring without a connection. They need notification permission. See [Permissions](/docs/permissions).' },
      { callout: 'tip', title: 'Alarms not ringing?', body: 'Some phones pause apps to save battery. See [Troubleshooting](/docs/troubleshooting#alarms-do-not-ring).' },
    ],
    next: ['tasks', 'troubleshooting'],
  },
  {
    slug: 'tasks',
    title: 'Tasks and deadlines',
    group: 'Your day',
    description: 'Add deadlines for exams and assignments, or import due dates from a syllabus.',
    body: [
      { p: '**Tasks** shows what is due next and how long you have left, then groups the rest by due date. Tap a day in the 7-day strip to see only that day, and **Show all** to go back.' },
      { h2: 'Add a task' },
      { steps: ['Tap **New task** on Tasks, or **+ ▸ New task**.', 'Pick a type: exam, quiz, assignment, project, or other.', 'Link it to a class if you like, set the due date and time, and save.'] },
      { h2: 'Scan a syllabus' },
      { p: 'Dormo can find every due date in a syllabus, announcement, or class post.' },
      { steps: [
        'Tap **Scan a syllabus** on Tasks, or choose **+ ▸ Scan syllabus**.',
        'Take a photo, choose an image, import a PDF, or paste the text.',
        'Review the results. For pasted text, tap **Find deadlines** first.',
        'Fix anything marked **Set a date**, **Check date**, or **Check time**, then save.',
      ] },
      { p: 'A deadline with no time is set to 11:59 PM on its due date.' },
      { h2: 'Finish a task' },
      { p: 'Tick it off and it moves to **Done** at the bottom of the page. Ticked the wrong one? Tap it again right away, or open **Done** and untick it. When nothing is left, Tasks shows **All clear**.' },
    ],
    next: ['today', 'alarms'],
  },

  // ─── Dorm kitchen ──────────────────────────────────────────────────────
  {
    slug: 'recipes',
    title: 'Recipes',
    group: 'Dorm kitchen',
    description: 'Find recipes you can make with a rice cooker, kettle, or microwave.',
    body: [
      { p: 'The **Kitchen** tab opens on **Recipes**: 200 dorm-budget meals built for small spaces and simple appliances.' },
      { h2: 'Find a recipe' },
      { p: 'Filter by **All**, **Breakfast**, **Lunch**, **Dinner**, **Merienda**, **Drinks**, or **Desserts**, then tap a recipe to see its **Ingredients** and **Steps**.' },
      { h2: 'Shop for what you are missing' },
      { p: 'On a recipe, tick the ingredients you already have, then tap the **missing to Grocery** button below them. The rest go straight to your [grocery list](/docs/meal-plan).' },
      { callout: 'tip', title: 'Recipes for your dorm setup', body: 'If you said you live in a dorm during setup, the Kitchen favours recipes that fit dorm appliances.' },
    ],
    next: ['meal-plan'],
  },
  {
    slug: 'meal-plan',
    title: 'Meal plan and grocery list',
    group: 'Dorm kitchen',
    description: 'Choose your meals and make a grocery list for the ingredients you need.',
    body: [
      { h2: 'Plan your meals' },
      { steps: ['Open **Kitchen ▸ Plan**.', 'Tap a meal slot on any day.', 'Pick a recipe. To empty a slot, tap it and choose **Remove**.'] },
      { p: 'Today’s planned meal also shows on the Today tab.' },
      { h2: 'Build your grocery list' },
      { list: [
        'In **Kitchen ▸ Grocery**, tap **Add from your meal plan** to add everything your plan needs.',
        'Type in **Add an item** for anything else.',
        'Tick items off as you shop.',
      ] },
    ],
    next: ['recipes'],
  },

  // ─── Dormo ─────────────────────────────────────────────────────────────
  {
    slug: 'ask-dormo',
    title: 'Ask Dormo',
    group: 'Dormo',
    description: 'Ask Dormo when you’re free, what’s due, or what you can cook tonight.',
    body: [
      { p: 'Dormo is a chat assistant that knows your classes and deadlines. Open it from the Dormo button on Today or from **Settings**.' },
      { h2: 'Things to ask' },
      { list: ['What’s next today?', 'When am I free this week?', 'What’s due soon?', 'Quick dinner idea'] },
      { p: 'Tap a suggestion or type your own question in **Ask about your week**.' },
      { callout: 'note', title: 'Needs a connection', body: 'Ask Dormo works online. If Dormo cannot answer, you will see a short message. Try again in a moment.' },
    ],
    next: ['privacy'],
  },

  // ─── On your phone ─────────────────────────────────────────────────────
  {
    slug: 'wallpaper-widgets',
    title: 'Wallpaper and widgets',
    group: 'On your phone',
    description: 'Save your schedule as a Lock Screen wallpaper, share it, or put widgets on your home screen.',
    body: [
      { h2: 'Make a schedule wallpaper' },
      { p: 'A schedule wallpaper puts your week on your Lock Screen. It sits between the clock and the bottom buttons, and resizes to fit your week.' },
      { steps: [
        'Open **Settings ▸ Schedule wallpaper**, or **Schedule wallpaper** at the bottom of the Widgets screen.',
        'Choose a **Background** and a **Layout**: **List** or **Timetable**. Backgrounds with a crown come with Pro.',
        'Turn **Show rooms** on or off.',
        'Tap **Save to Photos**.',
        'Open the image in Photos or Gallery and choose **Set as wallpaper**.',
      ] },
      { p: 'The clock and buttons in the preview only help you check the fit. They are not saved in the image.' },
      { h2: 'Share your schedule' },
      { p: 'Tap the share button next to **Save to Photos**. Choose **As a picture** for chats and stories, or **As text** for a plain list your friends can paste anywhere.' },
      { h2: 'Widgets' },
      { p: 'Widgets put your classes and tasks on your Android home screen. They need the installed app.' },
      { steps: [
        'Open **Settings ▸ Widgets**.',
        'Pick a glass style: **Midnight**, **Clear**, or **Aura**, which matches your wallpaper. The free plan includes one style. Pro lets you switch any time.',
        'Tap **Add** next to a widget: **Next class**, **Classes left**, **Today**, **Up next bar**, or **Day planner**.',
      ] },
      { p: 'If nothing happens, long-press an empty spot on your home screen, tap **Widgets**, find Dormosaur and drag one in.' },
      { callout: 'note', title: 'When widgets update', body: 'They update about every 30 minutes, and each time you open Dormosaur. **Next class** and **Up next bar** also fit the Lock Screen on Android 16 and newer.' },
    ],
    next: ['schedule', 'permissions'],
  },

  // ─── Account & data ────────────────────────────────────────────────────
  {
    slug: 'account',
    title: 'Account and sign-in',
    group: 'Account & data',
    description: 'Create an account with email or Google and get help signing in.',
    body: [
      { p: 'Dormosaur needs an account so your schedule, tasks, and meals are saved and come back if you reinstall.' },
      { h2: 'Create an account' },
      { steps: [
        'Tap **Let’s get started!**.',
        'Enter your name, email, and a password of at least 8 characters. Or tap **Continue with Google**.',
        'If you used email, open the confirmation email and tap the link. Then log in.',
      ] },
      { callout: 'tip', title: 'Confirmation email not arriving?', body: 'Check your spam folder. If you signed up with Google before, no email is sent because your account already exists. Tap **Continue with Google** and choose the same account.' },
      { h2: 'Sign out' },
      { p: 'Open **Settings** and tap **Sign out**, then confirm. Your data stays with your account for the next time you log in.' },
      { h2: 'Forgot your password or want your account deleted?' },
      { p: 'To delete your account, open **Settings** and tap **Delete account**. It starts an email to support for you to send. If you cannot recover your password, see [Contact support](/docs/contact).' },
    ],
    next: ['settings', 'privacy'],
  },
  {
    slug: 'settings',
    title: 'Settings',
    group: 'Account & data',
    description: 'Update your profile or theme, and find the settings for alarms, scanning, and wallpaper.',
    body: [
      { p: 'Open **Settings** from the last tab at the bottom.' },
      { h2: 'Profile' },
      { p: 'Tap your name to edit your photo, **Name**, **School**, year level, and dorm, then tap **Save changes**.' },
      { h2: 'Appearance' },
      { p: 'Tap **Light**, **Dark**, or **Auto**. **Auto** follows your phone’s theme.' },
      { h2: 'Tools' },
      { list: ['**Scan a schedule**: [import a schedule](/docs/import).', '**Class alarms**: [change alarm times](/docs/alarms).', '**Widgets** and **Schedule wallpaper**: [wallpaper and widgets](/docs/wallpaper-widgets).'] },
    ],
    next: ['account'],
  },
  {
    slug: 'permissions',
    title: 'Permissions',
    group: 'Account & data',
    description: 'See which Android permissions Dormosaur needs and how to change them.',
    body: [
      { p: 'Dormosaur asks for a permission only when you use the feature that needs it.' },
      { h2: 'What each permission is for' },
      { list: [
        '**Notifications**: class alarms. Without it, alarms cannot ring. Everything else still works.',
        '**Camera**: taking a photo of a printed schedule or syllabus. You can choose a screenshot or file instead.',
        '**Photos**: choosing a screenshot to scan, and saving your schedule wallpaper.',
      ] },
      { h2: 'Change a permission' },
      { p: 'Open Android **Settings ▸ Apps ▸ Dormosaur ▸ Permissions** and turn it on or off.' },
    ],
    next: ['privacy'],
  },
  {
    slug: 'privacy',
    title: 'Privacy and data',
    group: 'Account & data',
    description: 'See what Dormosaur saves to your account and what it processes when you scan a file.',
    body: [
      { p: 'Dormosaur is private by design and has zero ads.' },
      { h2: 'What is stored' },
      { p: 'Your profile, classes, alarms, tasks, meal plan, and grocery list are saved to your account so they sync after a reinstall. Your data is tied to your account and protected so only you can read it.' },
      { h2: 'What is sent when you scan' },
      { p: 'When you scan a schedule or syllabus, the image, PDF, or text you chose is sent securely to read the classes or due dates. It is used only for that read.' },
      { h2: 'What we never do' },
      { list: ['We never sell your data.', 'We never show your data to advertisers. There are no ads at all.'] },
      { p: 'Read the full [Privacy Policy](/privacy) for every detail, including the services that process your data and how to delete your account.' },
      { p: 'Questions about your data? See [Contact support](/docs/contact).' },
    ],
    next: ['permissions', 'account'],
  },

  // ─── Help ──────────────────────────────────────────────────────────────
  {
    slug: 'faq',
    title: 'FAQ',
    group: 'Help',
    description: 'Check what’s free, what works offline, and which devices can run Dormosaur.',
    body: [
      { h2: 'Is Dormosaur free?' },
      { p: 'Dormosaur is free to download and has no ads. The free plan includes your schedule, tasks, class alarms 15 minutes before class, a meal plan for the next 3 days, and all 200 recipes. You also get 3 AI schedule scans, 3 syllabus scans, and 15 Ask Dormo messages a day. **Dormosaur Pro** includes unlimited scans, 100 Ask Dormo messages a day, alarms 30 or 60 minutes before class, weekly meal planning with grocery list export, and extra wallpaper themes without a watermark.' },
      { h2: 'Why is it an APK and not on the Play Store?' },
      { p: 'We ship the Android app directly while we prepare store listings. See [Install the APK](/docs/install).' },
      { h2: 'Can I import my schedule from a photo?' },
      { p: 'Yes. Use a screenshot, a photo, a PDF, or pasted text, then review every class before saving. See [Import your schedule](/docs/import).' },
      { h2: 'Does it work offline?' },
      { p: 'Class alarms ring with no signal. Scanning, Ask Dormo, and saving changes need a connection.' },
      { h2: 'Can I change how early alarms ring?' },
      { p: 'Free accounts ring 15 minutes before class; **Dormosaur Pro** unlocks 30 and 60 minute alarm leads. See [Class alarms](/docs/alarms).' },
      { h2: 'Does it have home screen widgets?' },
      { p: 'Yes, on Android with the installed app. Open **Settings ▸ Widgets** and tap **Add**. You can also save a schedule wallpaper for your Lock Screen. See [Wallpaper and widgets](/docs/wallpaper-widgets).' },
      { h2: 'Can I use it on iPhone or a computer?' },
      { p: 'Yes. Open [app.dormosaur.xyz](https://app.dormosaur.xyz) in any browser and sign in. On iPhone, add it to your Home Screen so it opens full screen and can send class alarms. The app you install is Android only for now. See [Install Dormosaur](/docs/install).' },
    ],
    next: ['troubleshooting'],
  },
  {
    slug: 'troubleshooting',
    title: 'Troubleshooting',
    group: 'Help',
    description: 'Follow these steps if the app won’t install, scans miss classes, alarms don’t ring, or you can’t sign in.',
    body: [
      { h2: 'The APK will not install' },
      { list: [
        'Allow your browser to **Install unknown apps** when Android asks.',
        'Check that your phone runs Android 8 or later and has free storage space.',
        'Download the APK again. A download that stopped early cannot install.',
      ] },
      { h2: 'The scan found nothing or got classes wrong' },
      { list: [
        'Use the original PDF or a screenshot instead of a photo or copied text.',
        'Make sure the image shows the whole schedule table and is not blurry.',
        'If the PDF is over 3 MB, export only the schedule page.',
        'Fix any remaining class by hand on the review screen.',
      ] },
      { h2: 'Alarms do not ring' },
      { steps: [
        'Check that the alarm switch is on in **Class alarms**.',
        'Allow notifications for Dormosaur in Android settings.',
        'Turn off battery optimisation for Dormosaur: **Settings ▸ Apps ▸ Dormosaur ▸ Battery ▸ Unrestricted**. The exact path differs by phone brand.',
      ] },
      { h2: 'I cannot log in' },
      { list: [
        'If you signed up with email, confirm your email first. Dormo shows **Confirm your email first, then log in.** until you do.',
        'If you signed up with Google, use **Continue with Google** again.',
        'If you forgot your password, [contact support](/docs/contact).',
      ] },
      { h2: 'Ask Dormo does not answer' },
      { p: 'Check your connection and try again in a moment.' },
    ],
    next: ['contact'],
  },
  {
    slug: 'contact',
    title: 'Contact support',
    group: 'Help',
    description: 'Contact support for account help, a bug, or a schedule the scanner can’t read.',
    body: [
      { p: 'Most answers are in the [FAQ](/docs/faq) and [Troubleshooting](/docs/troubleshooting). If you are still stuck, write to us.' },
      { contact: true },
      { h2: 'What to include' },
      { list: [
        'The email on your Dormosaur account.',
        'Your phone model and Android version, or the browser you use.',
        'What you tried and what happened. A screenshot helps.',
        'For a scan problem, the schedule file if you are comfortable sharing it.',
      ] },
      { h2: 'Account requests' },
      { p: 'Write to us to reset a password you cannot recover, or to delete your account and its data.' },
    ],
  },
]

export const docHref = (slug: string) => (slug ? `/docs/${slug}` : '/docs')
export const getPage = (slug: string) => pages.find(p => p.slug === slug)

/** Reading order follows the sidebar. */
export function neighbours(slug: string) {
  const ordered = GROUPS.flatMap(g => pages.filter(p => p.group === g))
  const i = ordered.findIndex(p => p.slug === slug)
  return { prev: i > 0 ? ordered[i - 1] : undefined, next: i >= 0 ? ordered[i + 1] : undefined }
}

export const slugify = (s: string) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Plain text of a block, for search. */
export function blockText(b: Block): string {
  if ('h2' in b) return b.h2
  if ('p' in b) return b.p
  if ('steps' in b) return b.steps.join(' ')
  if ('list' in b) return b.list.join(' ')
  if ('callout' in b) return `${b.title} ${b.body}`
  return ''
}
