'use client';

import { useEffect, useState } from 'react';
import { setSound, soundOn } from './sound';

export function SoundSwitch() {
  const [on, setOn] = useState(true);
  useEffect(() => setOn(soundOn()), []);
  return (
    <button className="link sound" onClick={() => { setSound(!on); setOn(!on); }}>
      {on ? 'Turn sound off' : 'Turn sound on'}
    </button>
  );
}
