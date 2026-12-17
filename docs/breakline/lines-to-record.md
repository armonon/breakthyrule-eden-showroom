# BREAKLINE: announcer lines still to record

`breakline/voice.js` plays only takes that are already in `assets/audio/announcer/manifest.json`. These moments have no
fitting recording, so they are silent (the screen still says them). Recording costs money: nothing here is recorded
automatically. To use new takes, add them to `lines.json` under the ids below, record, and fill in the matching entry
in `LINES` in `breakline/voice.js`.

| Moment | New id | Voice | Suggested takes |
|---|---|---|---|
| Match point (either team) | `hype.bl.matchpoint` | hype | "Match point!" · "One round takes it!" · "This one could end it!" |
| 4–4, deciding round | `hype.bl.decider` | hype | "Four apiece. Last one decides!" · "Deciding round!" |
| Last one standing on your team | `hype.bl.last` | hype | "Last one standing!" · "It's all on you!" |
| Your team takes the flag | `hype.bl.flag.ours` | hype | "We've got the flag!" · "Flag's ours. Run it home!" |
| Their team takes the flag | `hype.bl.flag.theirs` | hype | "They've got the flag!" · "Stop that carrier!" |
| Sides swap after round four | `hype.bl.swap` | hype | "Switching ends!" |
| Overtime | `hype.bl.overtime` | hype | "Overtime!" · "Not over while that flag's moving!" |
| Round won | `hype.bl.round.won` | hype | "Round to you!" (now uses "That's a wrap!") |
| Round lost | `hype.bl.round.lost` | hype | "Round to them. Again!" (now uses the takes of `hype.death`) |

Already recorded and used: round start (`hype.go`), round and match won (`hype.finisher`), round and match lost (`hype.death`).
