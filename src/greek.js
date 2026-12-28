function sourceAnchor(label, url, rel) {
  return '<a href="' + url + '" target="_blank" rel="' + (rel || "noopener noreferrer") + '">' + label + "</a>";
}

function sourceLine(links) {
  return '<p class="source-line">Sources: ' + links.join(" · ") + "</p>";
}

function rulingCard(item) {
  return (
    '<article class="ruling">' +
      '<div class="ruling-top">' +
        "<div>" +
          '<p class="ruling-kicker">' + item.kicker + "</p>" +
          "<h3>" + item.bank + "</h3>" +
        "</div>" +
        '<span class="decision-badge">' + item.badge + "</span>" +
      "</div>" +
      '<dl class="ruling-facts">' +
        item.facts.map((fact) => "<div><dt>" + fact[0] + "</dt><dd>" + fact[1] + "</dd></div>").join("") +
      "</dl>" +
      item.body.map((paragraph) => "<p>" + paragraph + "</p>").join("") +
      sourceLine(item.sources) +
    "</article>"
  );
}

export function greekCartelHtml(incidentCards) {
  const fines = [
    ["Piraeus Bank", 12993482.86],
    ["National Bank of Greece", 9978799.18],
    ["Alpha Bank", 9110682.91],
    ["Eurobank", 7976790.63],
    ["Hellenic Bank Association", 1553242.87],
    ["Attica Bank", 143181.65]
  ];
  const maxFine = fines[0][1];
  const hcc = sourceAnchor("HCC Decision 838/2023", "https://epant.gr/en/decisions/item/2902-decision-838-2023.html");
  const deposits = sourceAnchor("HCC deposits inquiry", "https://epant.gr/en/information/press-releases/item/3647-press-release-sector-inquiry-into-bank-deposits-publication-of-the-final-report.html");
  const nbgSources = [
    sourceAnchor("The Press Project, 13 May 2026", "https://thepressproject.gr/court-rules-national-banks-e0-80-account-fee-illegal/"),
    sourceAnchor("PowerGame, 14 May 2026", "https://www.powergame.gr/en/banking/11104/greek-banks-face-legal-challenge-over-account-fees/"),
    sourceAnchor("PowerGame, 12 Nov 2026", "https://www.powergame.gr/en/banking/16457/court-of-appeal-dates-set-for-bank-e0-80-fee-lawsuits-in-greece/"),
    sourceAnchor("Indicator, 14 May 2026", "https://indicator.gr/i-ekpoizo-kataggellei-gia-parapliroforisi-tis-ethnikis-gia-ti-dikastiki-apofasi-agoges-kai-kata-eurobank-alpha")
  ];
  const alphaSources = [
    sourceAnchor("Diaforetiko, 6 Jul 2026", "https://www.diaforetiko.gr/ekpoizo-paranomi-i-miniaia-chreosi-ton-0-80-evro-stous-katathetikous-logariasmous-kai-tis-alpha-bank/"),
    sourceAnchor("PowerGame, 12 Nov 2026", "https://www.powergame.gr/en/banking/16457/court-of-appeal-dates-set-for-bank-e0-80-fee-lawsuits-in-greece/")
  ];
  const eurobankSource = sourceAnchor("Indicator, 14 May 2026", "https://indicator.gr/i-ekpoizo-kataggellei-gia-parapliroforisi-tis-ethnikis-gia-ti-dikastiki-apofasi-agoges-kai-kata-eurobank-alpha");

  return (
    '<article class="page greece-page">' +
      '<p class="eyebrow">Greece</p>' +
      "<h1>A sourced record of Greek <em>banking</em></h1>" +
      '<p class="lede">2026 court rulings on monthly account fees, the 2023 competition decision, and the Greek incidents in this dataset. An inquiry is not a finding of unlawful conduct.</p>' +
      '<nav class="greece-jumps" aria-label="On this page">' +
        '<button type="button" data-jump="fee-rulings">Court rulings</button>' +
        '<button type="button" data-jump="competition">Competition</button>' +
        '<button type="button" data-jump="incidents">Incidents</button>' +
        '<button type="button" data-jump="deposits">Deposits</button>' +
        '<button type="button" data-jump="attacks">Attacks</button>' +
        '<button type="button" data-jump="banks">Banks</button>' +
        '<button type="button" data-jump="alternatives">Alternatives</button>' +
      "</nav>" +

      '<section class="greece-block" id="fee-rulings">' +
        "<h2>2026 rulings on monthly account fees</h2>" +
        "<p>In 2026 the Athens Multi-Member Court of First Instance ruled on representative actions brought by EKPIZO, the Consumers’ Union for Quality of Life. Both first-instance decisions banned a monthly deposit-account fee and were declared provisionally enforceable. Appeals were scheduled after those rulings.</p>" +
        '<div class="ruling-list">' +
          rulingCard({
            kicker: "National Bank of Greece · 13 May 2026",
            bank: "€0.80 monthly fee ruled illegal",
            badge: "128/2026",
            facts: [
              ["Fee banned", "€0.80 / month"],
              ["Fine", "€50,000"],
              ["Status", "Provisionally enforceable"]
            ],
            body: [
              "Following a representative lawsuit by EKPIZO, the court ruled that National Bank of Greece’s €0.80 monthly fee on “Simple Savings” and “Simple Current” deposit accounts was illegal. The bank had told customers those accounts would become paid “privilege” accounts unless they objected within two months.",
              "The court found the bank’s information misleading. Services presented as paid privileges, including standing orders, IRIS transfers of up to €500, and account copies, were already free. It found a breach of the transparency and clear-information duties in Law 4537/2018 and EU Directive 2015/2366.",
              "The decision was declared provisionally enforceable, so the bank had to stop the charge without waiting for a final appeal. EKPIZO said the bank must reverse the charges. The court imposed a €50,000 fine, and reporting on the operative text records a further €3,000 for each violation of the ban. The appeal hearing was set for 3 December 2026.",
              "National Bank said the court upheld the opt-out contract change and found only the customer information insufficient. In November 2026, EKPIZO’s president said the first-instance rulings accepted the misleading-information claim and did not accept the challenge to the unilateral contract change."
            ],
            sources: nbgSources
          }) +
          rulingCard({
            kicker: "Alpha Bank · July 2026",
            bank: "€0.80 monthly fee ruled illegal",
            badge: "183/2026",
            facts: [
              ["Fee banned", "€0.80 / month"],
              ["Fine", "€40,000"],
              ["Status", "Provisionally enforceable"]
            ],
            body: [
              "In a second EKPIZO representative action, the court ruled Alpha Bank’s €0.80 monthly fee on “Simple Savings” and “Simple Current” deposit accounts illegal. The bank had told customers it would add the “my Alpha Benefit Base” package, with the fee applying unless they objected within two months.",
              "EKPIZO reported that the court found the customer notification misleading and non-transparent, because services presented as package benefits were already free, and that the fee term was unfair. The decision was declared provisionally enforceable, requiring an immediate halt and, EKPIZO said, reversal of the charges. The court imposed a €40,000 fine. The appeal hearing was set for 18 February 2027.",
              "PowerGame reported that the court rejected EKPIZO’s broader challenge to the bank’s general terms and found those terms compliant with Law 4537/2018, while still banning the fee because the customer information was inadequate or misleading."
            ],
            sources: alphaSources
          }) +
        "</div>" +
        '<article class="ruling ruling-pending">' +
          '<div class="ruling-top">' +
            "<div>" +
              '<p class="ruling-kicker">Eurobank · reported 14 May 2026</p>' +
              "<h3>€0.60 monthly account fee</h3>" +
            "</div>" +
            '<span class="decision-badge">No court ruling</span>' +
          "</div>" +
          '<dl class="ruling-facts">' +
            "<div><dt>Fee cited</dt><dd>€0.60 / month</dd></div>" +
            "<div><dt>Fine</dt><dd>None reported</dd></div>" +
            "<div><dt>Status</dt><dd>Challenge reported as expected</dd></div>" +
          "</dl>" +
          "<p>After the National Bank ruling, reporting on 14 May 2026 said a legal challenge against Eurobank was expected over its €0.60 monthly fee, and that EKPIZO said the bank had not informed customers of the change. That report does not record a filed judgment, and it predates the July Alpha Bank decision.</p>" +
          sourceLine([eurobankSource]) +
        "</article>" +
      "</section>" +

      '<section class="greece-block" id="competition"><h2>Decision 838/2023</h2>' +
      "<p>On 20 December 2023, the Hellenic Competition Commission adopted Decision 838/2023 under its settlement procedure. It found that Piraeus Bank, National Bank of Greece, Alpha Bank, Eurobank, Attica Bank and the Hellenic Bank Association infringed Article 1 of Law 3959/2011 and Article 101 TFEU. The Commission imposed fines and ordered cuts to the direct access fee for off-us ATM withdrawals from 1 January 2024, to be kept for three years.</p>" +
      '<div class="fine-chart">' + fines.map(([name, amount]) =>
        '<div class="fine-row"><span>' + name + '</span><i style="width:' + ((amount / maxFine) * 100) + '%"></i><span>€' + amount.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "</span></div>"
      ).join("") + "</div>" +
      "<p>Those amounts sum to €41,756,180.10. eKathimerini reported the total as 41.7 million euros and described the penalties as the result of a settlement.</p>" +
      sourceLine([hcc, sourceAnchor("eKathimerini, 22 Dec 2023", "https://www.ekathimerini.com/economy/1227784/competition-commission-fines-greek-banks-41-7-million-euros-for-concerted-practices/")]) +
      "</section>" +

      '<section class="greece-block" id="incidents">' +
        "<h2>Incidents</h2>" +
        "<p>Two Greek incidents are logged: the Snappi data-security incident and the DIAS cyberattack. Snappi’s registered office is in Ioannina. DIAS lists its office in Maroussi.</p>" +
        '<div class="list-grid">' + (incidentCards || '<p class="empty">No Greek incidents are logged.</p>') + "</div>" +
        sourceLine([
          sourceAnchor("Snappi announcement", "https://www.snappibank.com/en/blog/snappi-announcement-regarding-data-security-incident/"),
          sourceAnchor("eKathimerini on Snappi", "https://www.ekathimerini.com/economy/1325577/snappi-targeted-in-cyberattack-data-of-20737-customers-may-be-affected/"),
          sourceAnchor("eKathimerini on DIAS", "https://www.ekathimerini.com/news/1325544/dias-interbank-payment-system-targeted-in-ai-assisted-cyberattack/")
        ]) +
      "</section>" +

      '<section class="greece-block" id="deposits"><h2>Deposits inquiry</h2>' +
      "<p>The Hellenic Competition Commission published the final report of its sector inquiry into bank deposits on 10 November 2026. The inquiry covered 2019 to early 2025. The Commission describes the market as a tight oligopoly of Piraeus Bank, National Bank of Greece, Alpha Bank and Eurobank.</p>" +
      "<p>The Commission’s English press release says more than 90% of deposits are concentrated in those four banks. An HCC presentation on the Commission’s site states that in 2024 the four banks’ CR4 by assets was 94.65%, and that they represent about 95% of deposits. Crisis Monitor reported a 94.63% asset share for 2024 and said the four banks held over 90% of deposits.</p>" +
      "<p>The HCC press release sets out findings and proposals and does not announce fines. Crisis Monitor reported that the final report imposed no penalties and did not find unlawful collusion.</p>" +
      sourceLine([
        sourceAnchor("HCC press release, 10 Nov 2026", "https://epant.gr/en/information/press-releases/item/3647-press-release-sector-inquiry-into-bank-deposits-publication-of-the-final-report.html"),
        sourceAnchor("HCC sector inquiry presentation", "https://www.epant.gr/files/2026/live/katatheseis/HCC_Sector_Inquiry_into_Bank_Deposits.pdf"),
        sourceAnchor("Crisis Monitor, 11 Nov 2026", "https://crisismonitor.gr/en/2026/11/11/greek-competition-watchdog-banking-oligopoly-four-proposals/")
      ]) +
      "</section>" +

      '<section class="greece-block" id="attacks"><h2>Attacks</h2>' +
      "<p>Snappi said it was the target of a cyber security incident on 24 December 2026. It said personal information of 20,737 customers may have been affected, that services were operating as normal, and that it had seen no evidence that customer money was affected. The sources used here do not say whether the incident was still ongoing or resolved.</p>" +
      sourceLine([
        sourceAnchor("Snappi announcement, 25 Dec 2026", "https://www.snappibank.com/en/blog/snappi-announcement-regarding-data-security-incident/"),
        sourceAnchor("eKathimerini, 26 Dec 2026", "https://www.ekathimerini.com/economy/1325577/snappi-targeted-in-cyberattack-data-of-20737-customers-may-be-affected/"),
        sourceAnchor("Snappi, registered office", "https://www.snappibank.com/en/"),
        '<a href="/event/BT052">Incident record</a>'
      ]) +
      "<p>DIAS, which manages Greece’s interbank payment system, said it was targeted in a cyberattack involving AI tools. eKathimerini reported a limited leak of names, mobile numbers, tax numbers and IBANs. DIAS said no money was lost and that payment services continued to operate, while the investigation continued.</p>" +
      sourceLine([
        sourceAnchor("eKathimerini, 24 Dec 2026", "https://www.ekathimerini.com/news/1325544/dias-interbank-payment-system-targeted-in-ai-assisted-cyberattack/"),
        sourceAnchor("DIAS contact page", "https://www.dias.com.gr/en/contact/"),
        '<a href="/event/BT072">Incident record</a>'
      ]) +
      "</section>" +

      '<section class="greece-block" id="banks"><h2>Banks named in the record</h2>' +
      '<div class="bank-grid">' +
        "<article><h3>Piraeus Bank</h3><p>Named in Decision 838/2023, with a fine of €12,993,482.86, and named by the HCC as one of the four systemic banks in the deposits inquiry. Snappi’s official site says Snappi is a joint initiative between Piraeus Group and Natech.</p>" + sourceLine([hcc, deposits, sourceAnchor("snappibank.com", "https://www.snappibank.com/en/")]) + "</article>" +
        "<article><h3>National Bank of Greece</h3><p>Named in Decision 838/2023, with a fine of €9,978,799.18, and named by the HCC as one of the four systemic banks in the deposits inquiry. Decision 128/2026 banned its €0.80 monthly fee on simple deposit accounts.</p>" + sourceLine([hcc, deposits, nbgSources[0]]) + "</article>" +
        "<article><h3>Alpha Bank</h3><p>Named in Decision 838/2023, with a fine of €9,110,682.91, and named by the HCC as one of the four systemic banks in the deposits inquiry. Decision 183/2026 banned its €0.80 monthly fee on simple deposit accounts.</p>" + sourceLine([hcc, deposits, alphaSources[0]]) + "</article>" +
        "<article><h3>Eurobank</h3><p>Named in Decision 838/2023, with a fine of €7,976,790.63, and named by the HCC as one of the four systemic banks in the deposits inquiry. May 2026 reporting said a challenge was expected over its €0.60 monthly fee.</p>" + sourceLine([hcc, deposits, eurobankSource]) + "</article>" +
        "<article><h3>Attica Bank</h3><p>Named in Decision 838/2023, with a fine of €143,181.65.</p>" + sourceLine([hcc]) + "</article>" +
        "<article><h3>Hellenic Bank Association</h3><p>Named in Decision 838/2023, with a fine of €1,553,242.87.</p>" + sourceLine([hcc]) + "</article>" +
        "<article><h3>Snappi</h3><p>Snappi’s official site describes it as a Greek neobank and a joint initiative between Piraeus Group and Natech. It is also the subject of the December 2026 data-security incident logged here.</p>" + sourceLine([sourceAnchor("snappibank.com", "https://www.snappibank.com/en/"), sourceAnchor("Snappi announcement", "https://www.snappibank.com/en/blog/snappi-announcement-regarding-data-security-incident/")]) + "</article>" +
      "</div>" +
      "</section>" +

      '<section class="greece-block" id="alternatives"><h2>Alternatives</h2>' +
      '<div class="alt-grid">' +
        '<article class="alt-lead"><h3>Anodos</h3><p>Anodos is a banking alternative built for those whose lives don\'t fit in traditional banking borders. It\'s built for privacy, freedom, and it\'s the first blockchain-based neobank in Greece.</p><p class="source-line">Source: ' + sourceAnchor("anodos.finance", "https://anodos.finance?utm_source=banksdown&amp;utm_medium=greekcartel&amp;utm_campaign=sponsor", "sponsored noopener") + "</p></article>" +
        "<article><h3>Snappi</h3><p>Snappi is the first Greek neobank fully licensed by the European Central Bank. It is a joint initiative between Piraeus Group and Natech.</p><p class=\"source-line\">Source: " + sourceAnchor("snappibank.com", "https://www.snappibank.com/en/") + "</p></article>" +
        "<article><h3>Revolut</h3><p>Revolut is a European licensed digital bank offering multi-currency accounts, cards, and instant transfers across Europe and Greece.</p><p class=\"source-line\">Source: " + sourceAnchor("revolut.com/en-GR", "https://www.revolut.com/en-GR/") + "</p></article>" +
      "</div>" +
      "</section>" +
    "</article>"
  );
}
