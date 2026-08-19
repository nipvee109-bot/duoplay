const fs = require('fs');

function prepend(file, line) {
  let content = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(file, line + '\n' + content);
}

prepend('src/components/ui/Button.tsx', "import type { ButtonHTMLAttributes, ReactNode } from 'react';");
prepend('src/components/ui/Card.tsx', "import type { HTMLAttributes, ReactNode } from 'react';");
prepend('src/components/ui/Input.tsx', "import type { InputHTMLAttributes } from 'react';");

let buttonContent = fs.readFileSync('src/components/ui/Button.tsx', 'utf8');
buttonContent = buttonContent.replace(/interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {/, "interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {\n  children?: ReactNode;");
fs.writeFileSync('src/components/ui/Button.tsx', buttonContent);

let cardContent = fs.readFileSync('src/components/ui/Card.tsx', 'utf8');
cardContent = cardContent.replace(/interface CardProps extends HTMLAttributes<HTMLDivElement> {/, "interface CardProps extends HTMLAttributes<HTMLDivElement> {\n  children?: ReactNode;");
fs.writeFileSync('src/components/ui/Card.tsx', cardContent);

// Add missing React hooks
let wkb = fs.readFileSync('src/pages/games/WhoKnowsBetter.tsx', 'utf8');
wkb = "import { useState, useEffect } from 'react';\n" + wkb;
fs.writeFileSync('src/pages/games/WhoKnowsBetter.tsx', wkb);

let home = fs.readFileSync('src/pages/Home.tsx', 'utf8');
home = "import { useState } from 'react';\n" + home;
fs.writeFileSync('src/pages/Home.tsx', home);

let join = fs.readFileSync('src/pages/JoinRoom.tsx', 'utf8');
join = "import { useState } from 'react';\n" + join;
fs.writeFileSync('src/pages/JoinRoom.tsx', join);
