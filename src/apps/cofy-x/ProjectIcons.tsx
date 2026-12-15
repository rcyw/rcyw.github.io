// Each edge follows the 32 × 32 grid, even on high-density displays.
const icon = {
  viewBox: '0 0 32 32',
  shapeRendering: 'crispEdges',
  'aria-hidden': true,
};

export function XSpaceIcon() {
  return (
    <svg {...icon}>
      {/* The far side of the orbit passes behind the cube. */}
      <path
        fill="#382341"
        d="M1 22V20H2V19H3V18H4V17H6V16H7V21H5V22H4V23H1Z M21 7H24V6H29V7H30V10H23V9H21Z"
      />
      <path
        fill="#f3a444"
        d="M2 22V20H3V19H4V18H6V20H4V21H3V22Z M24 7H29V8H24Z"
      />
      <path
        fill="#171b42"
        d="M5 8H6V7H8V6H10V5H12V4H14V3H15V2H17V3H19V4H21V5H23V6H25V7H27V24H25V25H23V26H21V27H19V28H17V29H16V30H14V29H13V28H11V27H9V26H7V25H5Z"
      />
      <path
        fill="#b9deff"
        d="M6 9H7V8H9V7H11V6H13V5H15V4H17V5H19V6H21V7H23V8H25V9H23V10H21V11H19V12H17V13H15V14H14V13H12V12H10V11H8V10H6Z"
      />
      <path
        fill="#f2fbff"
        d="M6 9H7V8H9V7H11V6H13V5H15V4H17V5H16V6H14V7H12V8H10V9H9V10H6Z M11 11H12V12H11Z M13 12H15V13H13Z"
      />
      <path
        fill="#578ffe"
        d="M6 11H8V12H10V13H12V14H14V15H15V28H14V27H12V26H10V25H8V24H6Z"
      />
      <path
        fill="#91c6ff"
        d="M6 11H8V12H10V13H12V14H14V15H15V16H13V15H11V14H9V13H7V23H6Z"
      />
      <path
        fill="#3649b9"
        d="M16 14H18V13H20V12H22V11H24V10H26V23H24V24H22V25H20V26H18V27H16Z"
      />
      <path
        fill="#27378f"
        d="M16 27V26H18V25H20V24H22V23H24V12H26V23H24V24H22V25H20V26H18V27Z"
      />
      <path
        fill="#a9bfff"
        d="M16 14H18V13H20V12H22V11H24V10H26V11H24V12H22V13H20V14H18V15H17V27H16Z"
      />
      {/* Near arc with a gold edge and a point of light. */}
      <path
        fill="#382341"
        d="M1 21H4V23H7V22H10V21H12V20H14V19H16V18H18V17H20V16H21V15H23V14H24V13H25V12H26V11H27V10H28V8H29V7H30V8H31V11H30V13H29V14H28V15H27V16H26V17H24V18H23V19H21V20H20V21H18V22H16V23H14V24H12V25H10V26H7V27H3V26H2V25H1Z"
      />
      <path
        fill="#ffa442"
        d="M2 22H3V24H7V23H10V22H12V21H14V20H16V19H18V18H20V17H21V16H23V15H24V14H25V13H26V12H27V11H28V10H29V8H30V11H29V13H28V14H27V15H26V16H24V17H23V18H21V19H20V20H18V21H16V22H14V23H12V24H10V25H7V26H3V25H2Z"
      />
      <path
        fill="#ffe69e"
        d="M4 24H7V23H10V22H12V21H14V20H16V19H18V18H20V19H18V20H16V21H14V22H12V23H10V24H7V25H4Z"
      />
      <path fill="#37489e" d="M4 1H5V3H7V4H5V6H4V4H2V3H4Z M29 22H30V24H29Z" />
      <path fill="#fff" d="M22 12H23V14H25V15H23V17H22V15H20V14H22Z" />
    </svg>
  );
}

export function PeekLlmIcon() {
  return (
    <svg {...icon}>
      {/* Three model layers, from back to front. */}
      {[14, 7, 0].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <path
            fill="#302437"
            d="M2 6H5V5H7V4H10V3H12V2H16V3H18V4H21V5H23V6H26V11H24V12H22V13H19V14H17V15H15V16H13V15H11V14H9V13H6V12H4V11H2Z"
          />
          <path
            fill="#b56332"
            d="M3 7H25V10H23V11H21V12H18V13H16V14H12V13H10V12H7V11H5V10H3Z"
          />
          <path fill="#f5a349" d="M3 7H14V14H12V13H10V12H7V11H5V10H3Z" />
          <path
            fill="#ffe3a3"
            d="M3 7H6V6H8V5H11V4H13V3H15V4H18V5H20V6H23V7H25V8H22V9H19V10H17V11H15V12H13V11H11V10H9V9H6V8H3Z"
          />
          <path
            fill="#fff9e6"
            d="M3 7H6V6H8V5H11V4H13V3H15V4H14V5H12V6H9V7H7V8H3Z"
          />
          <path fill="#9c5525" d="M10 7H12V6H16V7H18V8H16V9H12V8H10Z" />
        </g>
      ))}
      {/* Brass lens, with a small blue iris. */}
      <path
        fill="#192137"
        d="M21 25V20H25V21H26V22H27V23H28V24H29V25H30V26H31V29H30V30H29V31H26V30H25V29H24V28H23V27H22V25Z"
      />
      <path
        fill="#52658d"
        d="M22 24H25V23H26V24H27V25H28V26H29V27H30V29H29V30H27V29H26V28H25V27H24V26H23V25H22Z"
      />
      <path
        fill="#bac8e9"
        d="M24 24H25V25H26V26H27V27H28V28H29V29H28V28H27V27H26V26H25V25H24Z"
      />
      <path
        fill="#17243d"
        d="M15 9H22V10H24V11H25V12H26V14H27V21H26V23H25V24H24V25H22V26H15V25H13V24H12V23H11V21H10V14H11V12H12V11H13V10H15Z"
      />
      <path
        fill="#d79242"
        d="M15 10H22V11H24V12H25V14H26V21H25V23H24V24H22V25H15V24H13V23H12V21H11V14H12V12H13V11H15Z"
      />
      <path
        fill="#fff1b4"
        d="M11 20V14H12V12H13V11H15V10H22V11H24V12H16V14H14V17H12V20Z"
      />
      <path
        fill="#59402f"
        d="M16 11H21V12H23V13H24V15H25V20H24V22H23V23H21V24H16V23H14V22H13V20H12V15H13V13H14V12H16Z"
      />
      <path
        fill="#a2e4ed"
        d="M16 12H21V13H23V15H24V20H23V22H21V23H16V22H14V20H13V15H14V13H16Z"
      />
      <path
        fill="#235277"
        d="M17 14H20V15H21V16H22V19H21V20H20V21H17V20H16V19H15V16H16V15H17Z"
      />
      <path fill="#14213d" d="M17 16H20V19H17Z" />
      <path fill="#fff" d="M15 14H18V16H17V17H15Z M20 20H22V21H20Z" />
    </svg>
  );
}

export function ChinaInTimeIcon() {
  return (
    <svg {...icon}>
      {/* A landscape scroll, with a cinnabar sun and a seal. */}
      <path fill="#35251f" d="M1 2H31V6H28V26H31V30H1V26H4V6H1Z" />
      <path fill="#bd7237" d="M2 3H30V5H2Z M2 27H30V29H2Z" />
      <path fill="#ffe4a0" d="M4 3H28V4H4Z M4 27H28V28H4Z" />
      <path fill="#d29f64" d="M5 4H27V28H5Z" />
      <path fill="#fff4d6" d="M6 5H26V27H6Z" />
      <path fill="#f1d19b" d="M6 5H26V7H6Z M6 25H26V27H6Z" />
      <path
        fill="#d64227"
        d="M18 8H21V9H22V10H23V13H22V14H21V15H18V14H17V13H16V10H17V9H18Z"
      />
      <path fill="#fa8051" d="M17 11V10H18V9H21V10H19V11Z" />
      <path
        fill="#a5c7ac"
        d="M6 13H7V12H8V11H9V10H10V11H11V12H12V13H13V14H16V15H18V14H19V13H21V14H23V13H24V12H25V11H26V20H6Z"
      />
      <path
        fill="#518e80"
        d="M6 16H8V15H9V14H10V13H11V11H12V10H14V12H15V13H16V15H17V16H20V15H22V14H24V13H26V20H6Z"
      />
      <path
        fill="#255957"
        d="M6 16H9V15H11V14H12V12H13V15H14V16H15V17H16V18H17V19H6Z M18 19V18H19V17H21V16H22V17H23V16H24V15H26V19Z"
      />
      <path fill="#94c4b9" d="M6 19H26V24H6Z" />
      <path
        fill="#fff7d7"
        d="M12 19H21V20H18V21H21V22H16V23H11V24H7V23H10V22H14V21H16V20H12Z"
      />
      <path
        fill="#173e40"
        d="M6 18H9V17H11V18H13V19H15V20H6Z M26 17H24V18H22V19H21V20H24V21H23V22H21V23H19V24H26Z"
      />
      <path fill="#af3023" d="M7 21H10V25H7Z" />
      <path fill="#ffdfab" d="M8 22H9V24H8Z" />
    </svg>
  );
}

export function AxvIcon() {
  return (
    <svg {...icon}>
      {/* AXV's monogram on a graphite workstation with a beveled CRT. */}
      <path
        fill="#1a1b25"
        d="M3 1H29V2H30V23H29V24H21V26H25V27H27V30H5V27H7V26H11V24H3V23H2V2H3Z"
      />
      <path fill="#9193a3" d="M12 24H20V27H24V28H26V29H6V28H8V27H12Z" />
      <path fill="#e3e5ee" d="M12 25H18V26H12Z M8 27H21V28H8Z" />
      <path fill="#646676" d="M3 2H29V23H3Z" />
      <path fill="#c9cbd5" d="M3 2H28V22H3Z" />
      <path fill="#fff" d="M3 2H28V3H4V22H3Z M5 20H27V21H5Z" />
      <path fill="#545469" d="M5 4H27V20H5Z" />
      <path fill="#20232a" d="M6 5H27V20H6Z" />
      <path fill="#313746" d="M7 6H25V7H21V8H17V9H13V10H10V11H7Z" />
      <path
        fill="#edf0ed"
        d="M10 18V16H11V14H12V12H13V10H14V8H15V7H17V8H18V10H19V12H20V14H21V16H22V17H23V18H21V17H20V15H19V13H18V12H17V10H15V12H14V14H13V16H12V18Z"
      />
      <path
        fill="#edf0ed"
        d="M13 13H18V12H19V11H20V9H21V7H23V9H22V11H21V13H20V14H19V16H18V18H16V16H17V14H13Z"
      />
      <path fill="#39404a" d="M22 21H26V23H22Z" />
      <path fill="#92ff93" d="M23 21H25V22H23Z" />
    </svg>
  );
}

export function DshConsoleIcon() {
  return (
    <svg {...icon}>
      {/* Overlapping sessions with the blue chevron and violet cursor. */}
      <path fill="#222034" d="M5 2H31V24H5Z" />
      <path fill="#7773a5" d="M6 3H30V23H6Z" />
      <path fill="#d8d6ff" d="M6 3H30V4H7V6H6Z M8 5H28V6H8Z" />
      <path fill="#282336" d="M1 7H28V30H1Z" />
      <path fill="#aaaab8" d="M2 8H27V29H2Z" />
      <path fill="#e6e5eb" d="M2 8H26V28H2Z" />
      <path fill="#fff" d="M2 8H26V9H3V28H2Z M5 10H7V12H5Z" />
      <path fill="#6b6a7d" d="M4 9H7V10H5V12H4Z M9 9H25V10H9Z M9 11H25V12H9Z" />
      <path fill="#15171d" d="M3 13H26V28H3Z" />
      <path fill="#303245" d="M4 14H25V15H4Z M4 15H5V26H4Z" />
      <path
        fill="#68a9ff"
        d="M7 16H10V17H11V18H12V19H13V20H14V22H13V23H12V24H11V25H10V26H7V24H8V23H9V22H10V20H9V19H8V18H7Z"
      />
      <path fill="#b9deff" d="M7 16H10V17H7Z M10 17H11V18H10Z" />
      <path fill="#d795ff" d="M15 24H22V26H15Z" />
      <path fill="#f1d5ff" d="M15 24H22V25H15Z" />
    </svg>
  );
}
