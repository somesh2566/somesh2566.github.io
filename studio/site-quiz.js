export function init(section) {
  const quiz = section.querySelector('.qz');
  const result = section.querySelector('.qz-result');
  const plans = JSON.parse(quiz.dataset.packages);
  quiz.addEventListener('submit', event => event.preventDefault());
  quiz.addEventListener('change', () => {
    const data = new FormData(quiz);
    const [goal, now, when] = ['goal','now','when'].map(key => data.get(key));
    const count = [goal, now, when].filter(Boolean).length;
    if (count < 3) {
      result.innerHTML = '<p class="qz-empty">' + count + ' of 3 answered. ' +
        (count === 2 ? 'One question left.' : 'Two questions left.') + '</p>';
      return;
    }
    const name = goal === 'sell' ? 'Store'
      : goal === 'leads' || now === 'leaky' || (goal === 'launch' && when !== 'month') ? 'Growth'
      : 'Starter';
    const plan = plans.find(p => p.name === name);
    result.innerHTML = '<div class="qz-pick"><p class="qz-kicker">We would start with</p>' +
      '<p class="qz-name"></p><p class="qz-for"></p><ul></ul><p class="qz-price"></p>' +
      '<a class="btn btn-primary">Prepare a brief</a></div>';
    result.querySelector('.qz-name').textContent = name;
    result.querySelector('.qz-for').textContent = plan.purpose + ' Here are a few options we can tailor to you.';
    result.querySelector('.qz-price').textContent = plan.price;
    for (const text of plan.features) {
      const item = document.createElement('li');
      item.textContent = text;
      result.querySelector('ul').append(item);
    }
    result.querySelector('a').href = '/?package=' + name + '#contact';
  });
}
