# Python Competitor Monitor — LeadForge Module 5

Competitor ki public qeematein aur ratings roz check karna, tabdeeli pakarna,
aur saboot ke saath report dena. Sirf Python standard library — koi pip
install nahi, is liye kahin bhi chal jata hai.

## Chalana
```bash
cd python-monitor
python3 monitor.py --sample     # farzi demo: run1 -> run2, diff report
python3 -m unittest test_monitor -v
python3 monitor.py --url https://example.com/prices --name "Rival"  # live public page
```

Sample mein jaan boojh kar tabdeeli rakhi hai: flooring promo **−8%**,
roofing qeemat + rating upar, aik nayi service. Monitor teeno pakarta hai,
jo nahi badla wo report mein nahi aata.

## Output
`output/` mein har run ki CSV + JSON snapshot aur diff JSON. Har row mein
source URL aur waqt hai — baghair saboot ke koi number nahi.

## GitHub Actions (roz khud-ba-khud)
`.github/workflows/competitor-monitor.yml` roz schedule par tests + monitor
chalata hai aur snapshots artifact mein rakhta hai. Public repo par muft hai.
Live page ke liye workflow mein commented step hai — sirf client ki manzoor
shuda public pages, robots.txt ki pabandi code mein hai.

## Usool (expert wala hissa)
- Sirf public data, login ke peeche ka data kabhi nahi
- robots.txt mana kare to ruk jao; polite delay har request se pehle
- Har number ke saath source link — client khud check kar sakay
- Demo competitor farzi hai, labelled hai; asal client ke competitor un ki ijazat se
