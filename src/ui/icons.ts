/** Smooth cel-shaded cartoon UI icons. */
import { INK, celEllipse, celRoundRect, inkFill, vSprite } from '../game/art/cartoon';
import { TAU } from '../game/util';

export const UI = {
  pause: vSprite(12, 12, (g) => {
    celRoundRect(g, 2.2, 1.8, 3.0, 8.4, 1.0, '#fff2e0', '#c8a68e', '#ffffff', 1.0, INK);
    celRoundRect(g, 6.8, 1.8, 3.0, 8.4, 1.0, '#fff2e0', '#c8a68e', '#ffffff', 1.0, INK);
  }),
  music: vSprite(12, 12, (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 2.6;
    g.beginPath();
    g.moveTo(4.6, 8.6);
    g.lineTo(4.6, 2.6);
    g.lineTo(9.8, 1.8);
    g.lineTo(9.8, 7.6);
    g.stroke();
    g.strokeStyle = '#fff2e0';
    g.lineWidth = 1.4;
    g.stroke();
    celEllipse(g, 3.4, 9.0, 2.0, 1.5, '#fff2e0', '#c8a68e', '#ffffff', 0.9, INK);
    celEllipse(g, 8.6, 8.0, 2.0, 1.5, '#fff2e0', '#c8a68e', '#ffffff', 0.9, INK);
  }),
  musicOff: vSprite(12, 12, (g) => {
    g.strokeStyle = '#9a6a5a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(4.6, 8.6);
    g.lineTo(4.6, 2.6);
    g.lineTo(9.8, 1.8);
    g.lineTo(9.8, 7.6);
    g.stroke();
    celEllipse(g, 3.4, 9.0, 1.9, 1.4, '#9a6a5a', '#5a322c', '#c0907e', 0.85, INK);
    celEllipse(g, 8.6, 8.0, 1.9, 1.4, '#9a6a5a', '#5a322c', '#c0907e', 0.85, INK);
    g.strokeStyle = '#ff4a5a';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(1.8, 1.8);
    g.lineTo(10.2, 10.2);
    g.stroke();
  }),
  sound: vSprite(12, 12, (g) => {
    g.beginPath();
    g.moveTo(1.6, 4.4);
    g.lineTo(4.0, 4.4);
    g.lineTo(6.8, 2.0);
    g.lineTo(6.8, 10.0);
    g.lineTo(4.0, 7.6);
    g.lineTo(1.6, 7.6);
    g.closePath();
    inkFill(g, '#fff2e0', 1.0);
    g.strokeStyle = '#fff2e0';
    g.lineWidth = 1.25;
    g.beginPath();
    g.arc(6.6, 6, 2.2, -0.8, 0.8);
    g.stroke();
    g.beginPath();
    g.arc(6.6, 6, 3.9, -0.85, 0.85);
    g.stroke();
  }),
  soundOff: vSprite(12, 12, (g) => {
    g.beginPath();
    g.moveTo(1.6, 4.4);
    g.lineTo(4.0, 4.4);
    g.lineTo(6.8, 2.0);
    g.lineTo(6.8, 10.0);
    g.lineTo(4.0, 7.6);
    g.lineTo(1.6, 7.6);
    g.closePath();
    inkFill(g, '#9a6a5a', 0.9);
    g.strokeStyle = '#ff4a5a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(8.0, 4.0);
    g.lineTo(11.0, 8.0);
    g.moveTo(11.0, 4.0);
    g.lineTo(8.0, 8.0);
    g.stroke();
  }),
  back: vSprite(12, 12, (g) => {
    g.beginPath();
    g.moveTo(1.6, 6);
    g.lineTo(6.0, 2.0);
    g.lineTo(6.0, 4.4);
    g.lineTo(10.6, 4.4);
    g.lineTo(10.6, 7.6);
    g.lineTo(6.0, 7.6);
    g.lineTo(6.0, 10.0);
    g.closePath();
    inkFill(g, '#fff2e0', 1.0);
  }),
  lock: vSprite(12, 12, (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 2.8;
    g.beginPath();
    g.arc(6, 4.8, 2.6, Math.PI, 0);
    g.stroke();
    g.strokeStyle = '#e6d4be';
    g.lineWidth = 1.4;
    g.stroke();
    celRoundRect(g, 2.2, 5.2, 7.6, 5.6, 1.3, '#ffd34d', '#a86414', '#fff8c4', 1.0, INK);
    g.fillStyle = '#3a1a08';
    g.beginPath();
    g.arc(6, 7.8, 1.0, 0, TAU);
    g.fill();
  }),
  coin: vSprite(10, 10, (g) => {
    celEllipse(g, 5, 5, 3.8, 3.8, '#ffd34d', '#b8761a', '#fff8c4', 1.0, INK);
  }),
  skull: vSprite(11, 11, (g) => {
    celEllipse(g, 5.5, 4.6, 4.0, 3.4, '#fff2e0', '#b8a496', '#ffffff', 1.0, INK);
    celRoundRect(g, 3.5, 6.8, 4.0, 2.6, 0.8, '#fff2e0', '#b8a496', '#ffffff', 0.9, INK);
    g.fillStyle = '#24101c';
    g.beginPath();
    g.arc(4.0, 4.6, 1.0, 0, TAU);
    g.arc(7.0, 4.6, 1.0, 0, TAU);
    g.fill();
  }),
  flask: vSprite(12, 12, (g) => {
    g.beginPath();
    g.moveTo(4.6, 1.6);
    g.lineTo(7.4, 1.6);
    g.lineTo(7.4, 4.4);
    g.lineTo(10.2, 9.6);
    g.quadraticCurveTo(10.4, 10.8, 9.0, 10.8);
    g.lineTo(3.0, 10.8);
    g.quadraticCurveTo(1.6, 10.8, 1.8, 9.6);
    g.lineTo(4.6, 4.4);
    g.closePath();
    inkFill(g, '#5ff2ff', 1.0);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(4.4, 8.2, 1.0, 1.4, -0.3, 0, TAU);
    g.fill();
    celRoundRect(g, 3.8, 1.2, 4.4, 1.4, 0.6, '#fff2e0', '#b8a496', '#ffffff', 0.8, INK);
  }),
  check: vSprite(11, 11, (g) => {
    g.strokeStyle = INK;
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(2.0, 6.0);
    g.lineTo(4.6, 8.8);
    g.lineTo(9.4, 2.8);
    g.stroke();
    g.strokeStyle = '#5aff8a';
    g.lineWidth = 1.8;
    g.stroke();
  }),
};
