import ReactDOM from 'react-dom/client';
import './feedback.css';
import { FeedbackApp } from './app.tsx';

const params = new URLSearchParams(window.location.search);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <FeedbackApp token={params.get('t') ?? ''} />,
);
