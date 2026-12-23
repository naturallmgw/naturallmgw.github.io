// The six courses. key = the localStorage key each site already uses for "Mark done".
export const COURSES = [
  { id: 'sh', path: '/stack-and-heap/', key: 'sh-done', name: 'Stack & Heap', subject: 'C and C++',
    blurb: 'From your first C program down to memory, linking, assembly and how the compiler works.', hue: 'sh' },
  { id: 'descent', path: '/descent/', key: 'descent-done', name: 'Descent', subject: 'Python, machine learning and deep learning',
    blurb: 'Python first, then classic machine learning, then neural networks, with code that runs in your browser.', hue: 'de' },
  { id: 'koc', path: '/key-of-csharp/', key: 'koc-done', name: 'Key of C#', subject: 'C# and .NET',
    blurb: 'C# from the first line to async, LINQ, web APIs, desktop apps and shipping real software.', hue: 'ko' },
  { id: 'pm', path: '/play-mode/', key: 'pm-done', name: 'Play Mode', subject: 'Unity game development',
    blurb: 'Build games in Unity: characters, guns, enemies, animation, menus and much more.', hue: 'pm' },
  { id: 'cc', path: '/card-catalog/', key: 'cc-done', name: 'Card Catalog', subject: 'Databases',
    blurb: 'SQL, design, MongoDB, Redis and how databases work inside, with live playgrounds.', hue: 'cc' },
  { id: 'dt', path: '/drafting-table/', key: 'dt-done', name: 'Drafting Table', subject: 'Unreal Engine',
    blurb: 'Unreal Engine 5 with Blueprints and C++: characters, combat, AI, UI, multiplayer and shipping a game.', hue: 'dt' },
];
export const KEYS = COURSES.map((c) => c.key);
export const courseForPath = (p) => COURSES.find((c) => p.startsWith(c.path)) || null;
