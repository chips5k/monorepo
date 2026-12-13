# Imposterlab

While interviewing for a role at AnimeLab/Madman, I built a clone of their TV streaming user interface with React.
I was interested in how React would work with key-based navigation, which I solved via persistent refs with the useRef hook. I also wanted to replicate a "deployed" app, so I took advantage of Electron to treat this like a desktop app that can be run on any device.

At the time of developing this, I relied on the existing streaming platform's API to retrieve content for display. This platform no longer exists and, with the time that's passed, I've upgraded this repository to use mocked API responses and modernized the tooling with Vite to ensure it continues to function. I've also made changes to more easily showcase this as a regular web app.

To try it for yourself:

`cp .env.example .env` (switches on the mocked API responses)
`moon run imposterlab:dev`

Use the arrow keys to navigate the app.
