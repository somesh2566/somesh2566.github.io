// Atelier Vela: entry. Each concern lives in its own module.
import { prefersReducedMotion } from '../../../scripts/smooth';
import { playIntro } from './intro';
import { breathe } from './breathe';
import { drift } from './drift';
import { lookbook } from './lookbook';
import { shop, signup } from './shop';

shop();
signup();
lookbook();
if (!prefersReducedMotion()) {
  breathe();
  drift();
}
playIntro();
