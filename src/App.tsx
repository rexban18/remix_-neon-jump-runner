/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';
import GameLoader from './components/GameLoader';

export default function App() {
  const [loaded, setLoaded] = useState<boolean>(false);

  return (
    <div id="app-container" className="h-[100dvh] w-full bg-slate-950 overflow-hidden relative font-sans">
      {!loaded && <GameLoader onComplete={() => setLoaded(true)} />}
      <GameCanvas />
    </div>
  );
}
