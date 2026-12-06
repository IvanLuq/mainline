/* Mainline: the story of Mainline City, told by Mayor Hedley in the Town Hall (js/hall.js). A prologue, one chapter for
   each line, opened when the whole line is cleared and its landmark rises on the home screen, and an epilogue once
   every station is built. Each chapter tells, as a tale of the town, the idea its line teaches, then says it plainly
   in Git's words (learned, cmds). Content only and DOM-free: tests load it in Node. The pictures come from the town
   (js/town-data.js), so they are not named here. */
(function (G) {
'use strict';
const ML = G.ML;

ML.STORY = [
  { id: 'prologue', kicker: 'Prologue', title: 'How Mainline City began',
    tease: '',
    paras: [
      'When I first came here, this was an empty plain with one blue track across it. No stations, no houses, no trees. Just a sign by the track that said “Mainline”.',
      'The people who founded the city had one rule, and it’s carved over the door of this hall: nothing is built here until someone learns how. Every house, shop and platform you see stands because a person cleared a station.',
      'That’s where you come in. Each station you clear raises its building. Each line you finish raises a landmark, and every landmark has a story. I keep those stories here, in the city records.',
      'Finish a line and come back. I’ll tell you how its landmark came to be.'],
    learned: 'Clear a station and its building rises beside its line. Finish a whole line and its landmark rises, and its chapter opens here.', cmds: [] },

  { id: 'basics', line: 'basics', landmark: 'the windmill', title: 'The windmill that remembered',
    tease: 'One windy autumn, the city lost three weeks of plans. The miller had an idea.',
    paras: [
      'In the early days, the builders kept their plans on loose sheets of paper. One windy autumn the wind took the lot: three weeks of drawings, blown over the hills. Nobody could say what the bridge had looked like on Monday, or who had changed the station roof, or why.',
      'Maya, the miller, had an idea. Whenever a drawing was finished, she laid the sheets she wanted to keep on her loading table, put a copy of each one in a crate, and sealed it. On the lid she wrote the date, her name and one line about what had changed. The crates went into the windmill in a row, each one pointing back to the one before.',
      'Soon the whole town did it. Nobody sealed a crate with a half-done drawing in it by accident, because you chose the sheets first, on the table. And when someone spoiled a plan, they walked up to the mill and opened yesterday’s crate.',
      'The windmill still turns. There are thousands of crates inside, and not one has been lost.'],
    learned: 'A commit is a sealed crate: a snapshot of every file you staged, with an author, a date and a message, pointing to the commit before it. Staging is the loading table: you choose what goes in, then commit seals it, and the log reads the lids.',
    cmds: ['git add', 'git commit -m', 'git log', 'git diff'] },

  { id: 'branches', line: 'branches', landmark: 'the greenhouse', title: 'The greenhouse',
    tease: 'Sam wanted roses in the square. Priya wanted a fountain. They were both right.',
    paras: [
      'Sam and Priya both wanted to change the garden in the main square. Sam wanted roses. Priya wanted a fountain. Digging up the square to try either one would have closed it for everybody.',
      'So we built a greenhouse beside it. Each of them got a bed under the glass, laid out like the square was that morning, to dig however they liked. The square stayed open, and the gardeners kept tending it as usual.',
      'When Sam’s roses were ready, we planted them out in the square. It had everything it had before, and the roses too. That was the city’s first merge.',
      'Priya’s fountain was harder, because she and Sam had both changed the same corner: the roses grew right where her pipe had to run. The greenhouse couldn’t choose for them, so it put a stake in that corner with both plans tied to it. They talked it over, moved the pipe a metre, and pulled up the stake. We’ve called that a conflict ever since, and nobody here is afraid of one.'],
    learned: 'A branch is a new line of work that starts from a commit, so you can try things without touching main. Merging brings its work back. When both sides changed the same lines, Git marks the spot with conflict markers and you decide what stays.',
    cmds: ['git switch -c', 'git merge', 'git branch -d'] },

  { id: 'rewrite', line: 'rewrite', landmark: 'the hourglass', title: 'The timetable printer',
    tease: 'Leo tidied every timetable before it went to print. Then, one Tuesday, he tidied one too late.',
    paras: [
      'Leo printed the city’s timetables. Before every printing he spread the proofs across his bench and tidied them. He fixed a typo on the last page, joined two half-empty pages into one, and took out a stop that had been cancelled. If the main timetable had changed overnight, he moved his new pages so they came after the latest ones.',
      'Nobody minded, because nobody had a copy yet.',
      'Then, one Tuesday, he tidied a timetable that was already pinned up at every station. Passengers holding Monday’s copy waited at stops that no longer existed, and half the town missed the train to the coast.',
      'So the clockmaker built the hourglass, and Leo painted the rule on its base, the one every Git user learns: tidy your draft as much as you like, but once it’s printed and handed out, leave it alone.'],
    learned: 'Your commits are a draft until you share them. Amend fixes the last one, rebase replays your branch on top of the latest main, interactive rebase squashes or drops commits, and cherry-pick copies one. Each makes new commits with new hashes, so only rewrite what nobody else has.',
    cmds: ['git commit --amend', 'git rebase', 'git rebase -i', 'git cherry-pick'] },

  { id: 'undo', line: 'undo', landmark: 'the lighthouse', title: 'The lighthouse log',
    tease: 'The worst night in the city’s history began with a good intention.',
    paras: [
      'The worst night in the city’s history began with a good intention. A storm was coming, and Maya wanted the harbour plans tidy before it hit. In her hurry, she cut the last three days of work off the harbour line. Gone, or so we thought.',
      'Ben, the lighthouse keeper, keeps a log. Every time the red pin moves, he writes down where it was. When Maya came to him, white as a sheet, he opened the log and read it back: three days ago, here; yesterday, here. Her work wasn’t gone. Nothing pointed at it any more, that’s all. We pointed a line back at it, and the work came home.',
      'Since that night the city has two rules for mistakes. On a line only you ride, you may cut stations off. On a line everyone rides, you never cut: you add a new station that undoes the bad one, so nobody’s map goes out of date.',
      'And the shed beside the lighthouse? That’s where people park half-finished work when the bell rings and something urgent comes up.'],
    learned: 'Reset moves a branch back, keeping your changes (--soft) or throwing them away (--hard). Revert undoes a shared commit with a new one. Stash parks unfinished work, and the reflog lists everywhere HEAD has been, so a lost commit can be found again.',
    cmds: ['git reset --soft', 'git reset --hard', 'git revert', 'git stash', 'git reflog'] },

  { id: 'pro', line: 'pro', landmark: 'the observatory', title: 'The clocks that ran late',
    tease: 'One spring the station clocks began to run late, and nobody knew when it had started.',
    paras: [
      'One spring, the station clocks began to run late. Not all at once: a minute here, two minutes there. Nobody knew when it had started, and there had been a hundred repairs since the clocks were last right.',
      'Priya climbed up to the observatory with the repair book. She didn’t check all hundred repairs. She checked the one in the middle: were the clocks right after it? They were, so the fault came later. She checked the middle of the later half, then the middle of that. Seven checks, and she had it: repair number seventy-three, a gear put in backwards.',
      'The book also said who had last worked on each gear, so she could ask the right person what had happened instead of blaming the whole crew.',
      'Then she did one more thing. She fixed a brass plaque to the clock: “Right again, from here.” Ever since, the city’s best moments get plaques, and the observatory keeps watch over them.'],
    learned: 'Bisect finds the commit that broke something by testing the middle of the suspects each time, so a hundred commits take about seven checks. Blame shows who last changed each line. A tag names a commit that matters, like v1.0, and an alias gives a long command a short name.',
    cmds: ['git bisect', 'git blame', 'git tag', 'git config --global alias.st status'] },

  { id: 'remote', line: 'remote', landmark: 'the cargo ship', title: 'The ship across the water',
    tease: 'Leo moved across the water, and he took the whole city with him.',
    paras: [
      'The city grew too big for one workshop. Leo moved across the water to build on the other shore, and he took a full copy of every crate in the windmill with him. Not a summary: every crate, the whole history.',
      'Now there were two copies of the city, growing apart. So we bought a ship, and set up a depot that everybody shares. Every evening the ship carries our new crates over to the depot, and every morning it brings back whatever the others left there. We unload it on the quay and look before anything goes into the streets.',
      'The first winter, the ship came back with our cargo refused. Leo had delivered to the depot that afternoon, and the depot won’t let anybody throw away crates they’ve never seen. So we took Leo’s crates on board, stacked ours on top, and sailed again. Accepted.',
      'The captain has one standing order: never shove other people’s cargo off the quay to make room. If you really must replace what’s there, check first that nobody has added anything since you last looked.'],
    learned: 'A remote is another copy of the repository, usually on GitHub. Clone copies all of it, push sends your commits, fetch brings others’ commits without touching your files, and pull fetches and joins them in. A rejected push means fetch first, and --force-with-lease only replaces what you have seen.',
    cmds: ['git clone', 'git push', 'git fetch', 'git pull --rebase', 'git push --force-with-lease'] },

  { id: 'github', line: 'github', landmark: 'the Exchange', title: 'The Exchange',
    tease: 'Everybody wanted to help build the city. Not everybody could have a key.',
    paras: [
      'By now, people from everywhere wanted to help build the city: neighbours, visitors, folk from towns we had never heard of. We couldn’t give every one of them a key to the main yard.',
      'So we built the Exchange. Anybody can come in and pin a notice on the board about something that needs doing. Anybody can propose a change: here is my new line, please join it to main. The proposal hangs on the wall with its plans, and anybody can comment. An inspector walks the new track, and a row of lamps tests it by itself: green means it runs, red means it doesn’t. When the lamps are green and the inspector has signed, somebody opens the junction.',
      'People who can’t get into our yard at all make their own copy of the city’s plans, build in their copy, and send their proposal over from there. Some of our best stations started that way.',
      'And when a set of lines is finished, we ring the bell, give the plans a version number and hand out the printed map.'],
    learned: 'An issue tracks a job or a problem. A pull request proposes merging your branch into main, and reviews and automated checks decide when it is ready. A fork is your own copy of someone else’s repository, so you can contribute where you can’t push. A release marks a finished version.',
    cmds: ['gh issue create', 'gh pr create', 'gh pr review', 'gh pr merge', 'gh repo fork', 'gh release create'] },

  { id: 'epilogue', kicker: 'Epilogue', title: 'The keys to the city',
    tease: 'When the last landmark rises, come back here. I have something for you.',
    paras: [
      'The day the last landmark rose, the whole city came out. The windmill turned, the greenhouse glowed, the sand ran in the hourglass, the lighthouse swept the harbour, the observatory turned to the sky, the ship sounded its horn and the Exchange rang its bell.',
      'I’ve watched a lot of passengers come through this hall. Most stop after the first station. You built the whole network.',
      'Here’s something nobody tells you on your first day: Git is the same everywhere. The commands you typed here work on any computer, in any project, with any team. The city was practice. The network is real.',
      'So these are yours: the keys to the city. Come back whenever you like. The trains keep running, and there’s always a night shift to ride.'],
    learned: '', cmds: [] }
];

/* which chapters are open and read, for a profile: the prologue always, a line's chapter once all its stations are
   cleared, the epilogue once every station is (profile.seen.story holds the ones read) */
ML.storyState = function (P) {
  const done = (P && P.done) || {}, read = ((P && P.seen) || {}).story || {};
  const lineDone = id => ML.LEVELS.filter(l => l.line === id).every(l => done[l.id]);
  return ML.STORY.map(c => {
    const open = c.id === 'prologue' ? true : c.line ? lineDone(c.line) : ML.LEVELS.every(l => done[l.id]);
    return { id: c.id, open, read: !!read[c.id], fresh: open && !read[c.id] };
  });
};
})(typeof window !== 'undefined' ? window : globalThis);
