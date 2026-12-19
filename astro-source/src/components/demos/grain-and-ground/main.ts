// Grain & Ground: entry. Each concern lives in its own module.
// The open/closed line, hero entrance and order form run straight away (all cheap); the scroll inking and
// line boil wait for idle time and set themselves up only as they come near the viewport.
import { prefersReducedMotion } from '../../../scripts/smooth';
import { heroIntro, drawOnScroll, boil, onIdle } from './draw';
import { orderAhead, openStatus } from './order';

openStatus();
orderAhead();
heroIntro();
if (!prefersReducedMotion()) {
  onIdle(() => {
    drawOnScroll();
    boil();
  });
}
