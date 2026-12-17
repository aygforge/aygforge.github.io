/* V2 seller dialogue: customers who bring things to sell. Plain, original lines.
 * Keys hold arrays; CS.tl picks one deterministically. {item} {price} placeholders. */
(function (G) {
  'use strict';
  const CS = G.CS;
  const en = {}, tr = {};
  const L = (key, e, t) => { en[key] = e; tr[key] = t; };

  L('sdlg.greet', [
    'I cleared out my attic. You buy old things, yes?', 'My aunt left me this. I need the money more than the memories.',
    'Before you ask: no, it is not haunted. Probably.', 'I heard you pay fair. Let us test that.',
    'Found this at a flea market. I think it is worth more than I paid.', 'I am moving house and this will not fit in the van.',
    'My grandfather swore this was valuable. Let us find out.', 'Quick question: do you buy as well as sell?',
  ], [
    'Tavan arasını boşalttım. Eski eşya alıyorsunuz, değil mi?', 'Teyzemden kaldı. Paraya anılardan çok ihtiyacım var.',
    'Sormadan söyleyeyim: hayır, perili değil. Muhtemelen.', 'Adil ödediğinizi duydum. Bir deneyelim.',
    'Bit pazarında buldum. Ödediğimden fazla ettiğini düşünüyorum.', 'Taşınıyorum, bu da kamyonete sığmıyor.',
    'Dedem bunun değerli olduğuna yemin ederdi. Bakalım.', 'Kısa bir soru: satmanın yanında alıyor musunuz da?',
  ]);
  L('sdlg.pitch', [
    'This {item}. I want {price} coins for it.', 'I am asking {price} for the {item}. It is in good shape, I promise.',
    'The {item}: {price} coins and it is yours.', '{price} coins for this {item}. That is a fair price.',
    'Look at this {item}! {price} coins. You will not find another.',
  ], [
    'Bu {item}. Bunun için {price} coin istiyorum.', '{item} için {price} istiyorum. Durumu iyi, söz.',
    '{item}: {price} coin ve sizindir.', 'Bu {item} için {price} coin. Adil bir fiyat.',
    'Şu {item}\'e bakın! {price} coin. Bir benzerini bulamazsınız.',
  ]);
  L('sdlg.lower', [
    'Hmm. Fine. {price}, and that is me being generous.', 'You drive a hard bargain. {price}?', 'I could do {price}. Maybe.',
    'All right, all right. {price} coins.', 'Let us meet somewhere sensible. {price}.',
  ], [
    'Hmm. Peki. {price}, bu da cömertliğimden.', 'Sıkı pazarlık ediyorsunuz. {price}?', '{price} olabilir. Belki.',
    'Tamam, tamam. {price} coin.', 'Mantıklı bir yerde buluşalım. {price}.',
  ]);
  L('sdlg.firm', [
    '{price}. I will not go lower.', 'That is my last word: {price}.', 'No lower than {price}. I have bills too.',
  ], [
    '{price}. Daha aşağı inmem.', 'Son sözüm: {price}.', '{price}\'nin altına inmem. Benim de faturalarım var.',
  ]);
  L('sdlg.insult', [
    'Is that a joke? That would not buy a sandwich.', 'I did not come here to be laughed at.', 'Please. Do not insult the {item}.',
  ], [
    'Şaka mı bu? O parayla sandviç bile alınmaz.', 'Buraya alay edilmeye gelmedim.', 'Lütfen. {item}\'e hakaret etmeyin.',
  ]);
  L('sdlg.deal', ['Pleasure doing business.', 'Done! Take good care of it.', 'Deal. I hope it brings you luck.', 'Sold. Do not tell my aunt.'],
    ['Sizinle iş yapmak güzeldi.', 'Anlaştık! Ona iyi bakın.', 'Tamamdır. Umarım size şans getirir.', 'Satıldı. Teyzeme söylemeyin.']);
  L('sdlg.leave', ['Forget it. I will try the shop across town.', 'I am wasting my time here. Goodbye.', 'Basil Crowe will pay more, I bet.'],
    ['Boş verin. Şehrin öbür ucundaki dükkânı denerim.', 'Burada vaktimi harcıyorum. Hoşça kalın.', 'Basil Crowe daha fazla öder, eminim.']);
  L('sdlg.pass', ['Your loss. Good day.', 'Fine. Someone else will want it.', 'All right. Maybe next time.'],
    ['Siz kaybedersiniz. İyi günler.', 'Peki. Başkası ister.', 'Tamam. Belki bir dahaki sefere.']);
  L('sdlg.inspect', ['Go ahead, take a closer look.', 'Careful with it! Fine, look all you want.', 'Inspect away. You will see I am honest.'],
    ['Buyurun, yakından bakın.', 'Dikkatli olun! Peki, istediğiniz kadar bakın.', 'İnceleyin. Dürüst olduğumu göreceksiniz.']);
  L('sdlg.nervous', ['Why are you looking at it like that?', 'It is real. Of course it is real. Why?', 'Can we hurry this up, please?'],
    ['Neden ona öyle bakıyorsunuz?', 'Gerçek. Elbette gerçek. Neden sordunuz?', 'Biraz acele edebilir miyiz, lütfen?']);
  L('sdlg.annoyed', ['You are poking it more than buying it.', 'Enough looking. Are you buying or not?'],
    ['Almaktan çok kurcalıyorsunuz.', 'Bakmak yeter. Alacak mısınız, almayacak mısınız?']);
  L('sdlg.reported', ['You called the constable on me? Unbelievable!', 'I was only holding it for a friend!'],
    ['Polisi mi çağırdınız? İnanılmaz!', 'Sadece bir arkadaşım için tutuyordum!']);
  L('dlg.fakeReveal', ['Wait. This {item} is a replica. I can offer {price}, no more.', 'A cheap copy! I will give you {price} for the novelty.'],
    ['Bir dakika. Bu {item} bir kopya. En fazla {price} veririm.', 'Ucuz bir taklit! Hatırına {price} veririm.']);

  CS.i18n.add('en', en); CS.i18n.add('tr', tr);
})(typeof window !== 'undefined' ? window : globalThis);
