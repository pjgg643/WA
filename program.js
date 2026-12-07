import * as M from './model.js';

// Each week asks for one behavior experiment, not seven new commitments.
export const weeks=[
 {title:'Build your minimum',practice:'Keep three anchors: begin with one morning routine item, pick one must-do, and close the day by setting out something for tomorrow.',minimum:'Do one two-minute anchor. Pick the easiest one to start.',review:'Which anchor made it easier to keep another promise?'},
 {title:'Make the start easy',practice:'Before you stop tonight, put what you need for tomorrow’s first action where you’ll see it.',minimum:'Set out just one thing for your first action tomorrow.',review:'What setup made starting feel easier?'},
 {title:'Protect your attention',practice:'Before your first work block, put distracting apps out of reach and open only what you need for the first task.',minimum:'Put your phone out of reach for the first five minutes.',review:'When did you reach for a distraction, and what helped you return?'},
 {title:'Practice returning',practice:'If one commitment slips, do the next scheduled action at its normal time. Don’t add catch-up work.',minimum:'Start the next scheduled action for two minutes.',review:'What helped you come back instead of abandoning the day?'},
 {title:'Build when there’s room',practice:'Keep the anchors that are working. Increase the dose of your chosen skill only when Build Capacity says you’re ready.',minimum:'Keep the anchors and use the current dose or a lighter practice.',review:'Did the routine leave enough time and energy to rest?'},
 {title:'Finish one priority',practice:'Choose one outcome for your first focused block. Stop when it is done or the block ends.',minimum:'Spend five minutes on the next step and write down where to restart.',review:'Which one priority was worth protecting?'},
 {title:'Make weekends work for you',practice:'Batch one thing that repeatedly slows down your evenings. Leave a block for something you enjoy.',minimum:'Prep just the item you’ll need first tomorrow.',review:'What did you batch that genuinely made the week lighter?'},
 {title:'Practice a clean shutdown',practice:'Name tomorrow’s first action, capture what’s open, and stop working at the time you intended.',minimum:'Write down tomorrow’s first action. Leave the rest for work time.',review:'What made it easier to stop without losing track of work?'},
 {title:'Keep what pays off',practice:'Pick one practice that makes another good behavior easier. Keep it this week; don’t add anything just to raise the score.',minimum:'Repeat the one action that helps the rest of the day go better.',review:'What’s pulling its weight, and what could you drop?'},
 {title:'Make it portable',practice:'Try a smaller version of your routine on a busy day. Use the same cue, but make the action short enough to fit.',minimum:'One anchor still counts as practice.',review:'Which minimum version would work on a busy or travel day?'},
 {title:'Make room for enjoyment',practice:'Protect one deliberate block of rest or fun. Treat it as part of the program, not something to earn.',minimum:'Take ten minutes of unhurried time without making it productive.',review:'What helped you rest without having to finish everything first?'},
 {title:'Write the plan you’ll keep',practice:'Pick the anchors you want to carry forward, the minimum for difficult days, and one cue that helps you start again.',minimum:'Name one anchor you want to keep after the arc.',review:'What could you keep doing even during a demanding month?'},
 {title:'Finish without starting over',practice:'Read your Proof archive. Choose one practice to keep and one thing you no longer need to track.',minimum:'Read one Proof entry and name what it says about you.',review:'What will make this lifestyle easier to keep after Day 90?'}
];
const daily=[
 ['Set the week','Read this week’s practice and try the smallest version first.'],
 ['Try it once','Use the practice during the routine you already have. Don’t create a second routine.'],
 ['Remove one obstacle','Make the next repetition easier before you stop for the day.'],
 ['Repeat, not harder','Keep the same practice. You don’t need to increase the effort.'],
 ['Notice what worked','Name one specific action that helped you follow through.'],
 ['Batch and rest','Do one helpful thing from Weekly Reset, then protect time for something enjoyable.'],
 ['Review and choose','Use the check-in below to choose the right amount for next week.']
];
export function lesson(d){const n=M.arcDay(d),index=Math.min(12,Math.max(0,Math.floor((n-1)/7)));return {n,index,...weeks[index],cue:n===90?['Finish the arc','Notice what you can now trust yourself to do.']:daily[M.weekday(d)]};}
