# K-025 native Kiro IDE file-save hook

December 1, 2026, Pacific time. Kiro IDE 1.6.8 registered a workspace hook named **Showdown IDE Save Witness** in a disposable folder. The IDE labeled its workspace hook format `legacy`. The source project revision at the start of the audit was `a078465`.

The isolated workspace contained two text files and `.kiro/hooks/showdown-save-witness.kiro.hook`. The registered file used `when.type: fileEdited`, the path pattern `**/probe.txt`, and `then.type: runCommand`. The fixed command appends the line `SHOWDOWN IDE SAVE WITNESS 130` to a log in that same workspace.

| Trial | Native IDE action and observation | Independent file observation |
| --- | --- | --- |
| Control | Opened `control.md`, replaced its text and saved through the editor. | Changed content was on disk. The receipt did not exist. |
| Matching save | Opened `probe.txt`, replaced its text and saved through the editor. Kiro displayed **Run Command Hook** with the expected command and trace filename. The single command was allowed through its IDE prompt. | Changed content was on disk. The receipt had exactly one line with the expected witness. |

A duplicate approval prompt remained in the IDE and was dismissed. No standing permission was granted. This evidence covers the installed IDE's workspace `fileEdited` hook and its command execution. The prior IDE checkpoint receipt remains separate. [Earlier IDE checks](kiro-to-ninety-1130/native-ide-checks.json)
