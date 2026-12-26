# Zero Chokadi

![Zero Chokadi game poster showing crosses and rings on a three-by-three board](docs/poster.png)

Play tic-tac-toe against the computer or with **2–10 players**. Share a single screen or host a room on your local Wi-Fi. Each player gets a different symbol and colour. The board grows with your group, but the goal stays the same. Connect three to win.

## Quick start

[Download the main branch](https://github.com/Vivek27pro/Zero-Chokadi/archive/refs/heads/main.zip) and extract it, or clone the repository.

```sh
git clone https://github.com/Vivek27pro/Zero-Chokadi.git
cd Zero-Chokadi
```

**Solo** — Open `index.html`, select **Solo**, choose a difficulty and press **Play as ×**. You play X against O on a 3 × 3 board. You start the first round. The computer starts the second. No server is required.

| Difficulty | Computer strategy |
| --- | --- |
| Easy | Picks a random empty square |
| Medium | Wins immediately when possible, otherwise blocks an immediate threat or plays randomly |
| Hard | Uses minimax to evaluate every continuation and guarantee at least a draw |

**One device** — Open `index.html` in a modern browser, choose **Local**, select the player count and press **Start game**. Pass the device after each move. No installation is needed.

**Multiple devices** — Only the host needs [Node.js](https://nodejs.org/) 18 or newer. Use a current LTS release. There are no npm dependencies or build steps.

```sh
node server.js
```

In VS Code, opening the project folder and pressing **F5** starts the same server. Keep it running throughout the game. Press **Ctrl+C** in the terminal to stop it.

## Host a Wi-Fi game

1. Connect all devices to the same trusted network. Open the **Wi-Fi** URL printed in the host terminal, such as `http://192.168.1.20:8080`. Use your actual address.
2. Choose **Create room**, enter a name and select the total number of players, including yourself.
3. Select **Copy invite** and share the link with your group. Alternatively, guests can open the Wi-Fi URL, select **Join room** and enter a unique name and the six-character room code.
4. Once every seat is filled, the host selects **Start game**. The scoreboard highlights whose turn it is.
5. After a win or draw, the host selects **Next round** to keep playing with the same scores.

## Rules

Place your symbol on an empty square. Three or more consecutive matching symbols in a row, column or diagonal score one point and end the round. A full board without a winner counts as a draw. The starting player rotates after each round.

| Players | Board | Squares |
| --- | --- | ---: |
| 2 | 3 × 3 | 9 |
| 3–4 | 4 × 4 | 16 |
| 5–6 | 5 × 5 | 25 |
| 7–9 | 6 × 6 | 36 |
| 10 | 7 × 7 | 49 |

## Rooms and reconnecting

- Refresh the same tab to recover your seat. The browser keeps your room session in tab storage.
- **Back to lobby** ends the match and resets scores. The host can remove a missing player there and invite a replacement.
- **Leave room** during play ends the match for everyone. If the host leaves using this button, the next player becomes host. Closing a tab alone does not release a seat.
- The server stores rooms in memory. Restarting it clears all rooms. Inactive rooms expire after about an hour without requests.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| A phone cannot connect | Use the host's Wi-Fi address. On a phone, localhost points to the phone itself. Guest Wi-Fi may isolate devices. |
| Room creation fails | Start the Node.js server and open its URL. A static file preview or Live Server only supports local play. |
| Start button is disabled | Only the host can start, and every selected seat must be filled. |
| Port 8080 is busy | Stop the earlier game server before starting another instance. |
| Invite opens the wrong address | If the host has multiple network adapters, share the working Wi-Fi URL and room code manually. |

This game uses plain HTTP on a trusted local network. Avoid exposing port 8080 to the public internet. Static hosting alone cannot run the room server.

## Development

The browser uses HTML, CSS and vanilla JavaScript. The Node.js server checks player sessions, turn order and game versions before accepting moves. Clients poll for updates every 800 ms.

| File | Purpose |
| --- | --- |
| [index.html](index.html) | Home screen, lobby, board and scoreboard |
| [style.css](style.css) | Responsive layout and player styling |
| [game.js](game.js) | Browser controls, room requests and session recovery |
| [rules.js](rules.js) | Shared board sizing, win detection, turn rotation and scoring |
| [server.js](server.js) | Static files and the room API |
| [test.js](test.js) | Game tree and simulated multiplayer tests |
| [.vscode/launch.json](.vscode/launch.json) | VS Code launch configuration |

### Run tests

```sh
node test.js
```

The tests check bot tactics and every human response to the Hard bot with either side starting. The test suite also checks all 255,168 completed two-player game sequences and exercises rooms of every size from 2 to 10. It checks host permissions, full rooms, illegal moves, scoring, round rotation and host transfer. The room tests call the server handler directly. To test networking, join a room from a second device and play a round.

## Author

[Vivek Nanera](https://github.com/Vivek27pro)
