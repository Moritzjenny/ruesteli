// All the story's content, in the order it must load. The engine imports only this.
import './q_main.js';
import './q_fac.js';
import { STATUE_TEXT, BRAZIER_ORDER } from './q_side.js';
import './q_night.js';
// (every line that names a file starts with "import": the deploy step stamps a version on exactly those)
export { STATUE_TEXT, BRAZIER_ORDER };
