import './style.css';
import { createChordView } from './ui/chordView';
import { createScaleView } from './ui/scaleView';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('#app が見つからない');
app.append(createScaleView(), createChordView());
