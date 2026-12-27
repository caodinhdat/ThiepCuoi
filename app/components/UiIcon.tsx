// Small, original stroke icon set for application chrome; never invitation artwork.
const paths={
 grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
 folder:"M3 7V5h6l2 2h10v13H3z",
 users:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 7 M22 21v-2a4 4 0 0 0-3-3.9",
 photo:"M3 3h18v18H3z M3 17l5-5 4 4 3-3 6 6 M16 8h.01",
 user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2",
 archive:"M3 3h18v5H3z M5 8v13h14V8 M10 12h4",
 card:"M3 5h18v14H3z M3 10h18 M6 15h4",
 settings:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2",
 mail:"M3 5h18v14H3z M3 5l9 8 9-8",
 check:"M20 6 9 17l-5-5",
 message:"M4 4h16v12H9l-5 4z",
 plus:"M12 5v14 M5 12h14",
 search:"M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M16 16l5 5",
 calendar:"M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18",
 edit:"M4 20h4L20 8l-4-4L4 16z M13 7l4 4",
 share:"M12 15V3 M7 8l5-5 5 5 M4 13v8h16v-8",
 screen:"M3 3h18v14H3z M12 17v4 M7 21h10",
} as const;
export type UiIconName=keyof typeof paths;
export function UiIcon({name}: {name:UiIconName}){return <svg className="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]}/></svg>}
