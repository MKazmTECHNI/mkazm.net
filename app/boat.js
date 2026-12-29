// Each paper screen in the cabin carries one or two of these.
const screens = [
  ["compsci", "physics"],
  ["literature", "philosophy"],
  ["robotics"],
  ["music", "anime"],
];

// A roofed pleasure boat, like the ones that used to pass under the bridge this
// site is drawn from. Everything is placed on a 440 x 360 grid, and one grid
// step is --u in globals.css, so the whole boat scales together.
export default function Boat() {
  return (
    <div className="boat">
      <img
        src="/portrait.webp"
        alt="Someone with messy brown hair and glasses in the boat’s window, leaning over a laptop"
        width="760"
        height="760"
      />

      <ul>
        {screens.map((words) => (
          <li key={words[0]}>
            {words.map((word) => (
              <span key={word}>{word} </span>
            ))}
          </li>
        ))}
      </ul>

      <svg viewBox="0 0 440 360" aria-hidden="true">
        {/* reflection */}
        <path
          className="reflection"
          d="M44 318H440M70 326H214M236 326H440M58 334H122M150 334H440M96 342H196M226 342H338M362 342H440M128 350H170M206 350H300M352 350H440"
        />

        {/* hull */}
        <path className="wood" d="M2 198C12 231 36 250 70 253H440V310H64C34 302 10 262 2 198Z" />
        <path className="shade" d="M15 246C27 270 44 281 72 284H440V310H64C42 304 26 280 15 246Z" />
        <path className="rail" d="M3 200C13 232 37 249 70 252H440" />
        <path className="dark" d="M2 190L10 193L16 224L7 220Z" />

        {/* posts, sill and beam */}
        <path className="dark" d="M62 40H67V250H62ZM190 40H195V250H190Z" />
        <path className="wood" d="M58 243H440V251H58Z" />
        <path className="wood" d="M52 36H440V44H52Z" />

        {/* roof */}
        <path className="dark" d="M32 42C58 37 78 20 132 11C214 -1 330 0 440 0V38H60C50 39 42 41 32 42Z" />
        <path className="board" d="M70 30C100 21 150 15 220 12S360 10 440 10M56 36C100 29 170 25 240 23.5S370 22 440 22" />
        <path className="rafters" d="M62 40H440" />
      </svg>

      <h2 className="slip">about</h2>
      <a href="https://github.com/MKazmTECHNI">github</a>
    </div>
  );
}
