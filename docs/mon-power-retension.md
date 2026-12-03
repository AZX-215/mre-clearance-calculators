# Mon Power re-sagging and re-tensioning audit

## FirstEnergy conductor references

The audit used FirstEnergy's Section 4 index (CS 04-001), the separate standards in the supplied construction-standard folder, and the corresponding sheets on PDF pages 121–134 of the December 2022 website compilation. Each of the 13 sag sheets contains three ruling-span tables. The page displays a full-sheet image from its source PDF and links to that PDF. Chart values, formatting, shading, and notes come directly from the original sheets.

| Standard | Printed title | Selector classification |
| --- | --- | --- |
| CS 04-600 | #4 (6/1) ACSR Bare Sag Tables | Primary and standalone bare neutral (Swan) |
| CS 04-601 | #2 (7 Str.) AAAC Bare Sag Tables | Primary and standalone bare neutral (Ames) |
| CS 04-602 | 1/0 (6/1 Str.) ACSR Bare Sag Tables | Primary and standalone bare neutral (Raven) |
| CS 04-604 | 336.4 (19 Str.) kcmil AAC Bare Sag Tables | Primary (Tulip) |
| CS 04-605 | 477 (18/1 Str) kcmil ACSR Bare Sag Tables | Primary (Pelican) |
| CS 04-606 | 636 (37 Str.) kcmil AAC Bare Sag Tables | Primary (Orchid) |
| CS 04-609 | 795 (37 Str.) AAC Bare Sag Tables | Primary (Arbutus) |
| CS 04-610 | Conductor Stringing Tensions | Separate tension reference used in the procedure's transmission encroachment workflow |
| CS 04-622 | # 6 Duplex with # 6 (6/1) ACSR Neutral Sag Tables | Multiplex secondary and #6 ACSR assembly member |
| CS 04-624 | 4 Triplex With 4 AAAC Neutral Sag Tables | Multiplex secondary and #4 AAAC assembly member |
| CS 04-626 | 1/0 Triplex with 1/0 ACSR Neutral Sag Tables | Multiplex secondary and 1/0 ACSR assembly member |
| CS 04-628 | 4/0 Triplex with 2/0 ACSR Neutral Sag Tables | Multiplex secondary and 2/0 ACSR assembly member |
| CS 04-636 | 1/0 Quadruplex with 1/0 ACSR Neutral Sag Tables | Multiplex secondary and 1/0 ACSR assembly member |
| CS 04-638 | 4/0 Quadruplex with 4/0 ACSR Neutral Sag Tables | Multiplex secondary and 4/0 ACSR assembly member |

CS 04-001 lists the seven bare charts under primary. The notes in CS 04-600, 04-601 and 04-602 also identify a bare-neutral application. Each reference still requires confirmation of the installed wire and applicable notes. Multiplex charts appear under their complete secondary assembly, including separate 1/0 Triplex and 1/0 Quadruplex entries.

The standalone neutral list uses the 19 bare Copperweld, CU, ACSR, AAAC and AAC wire labels in the Katapult Mon Power Model. Select a catalog entry after identifying it as the installed standalone neutral. CS 08-020 and 08-020.2 identify #6 CU, #6A CWD, #4 ACSR, #2 AAAC, 1/0 ACSR and 3/0 ACSR as neutral categories for clearance checks. Those standards give clearance criteria. The calculator uses only a verified FirstEnergy 32°F final-sag sheet for reference sag and an estimated final height.

## West Virginia MRE procedure review

The supplied *West Virginia MRE Procedures Manual* covers these under **Re-sagging / Re-Tensions**. Both workflows start with a clearance violation caused by obvious slack. The photos must show that condition, and the wire's weight must be considered. Use the estimated midpoint height to assess a potential remedy with the appropriate project criteria and field conditions.

- **Power.** Under **Principles of Re-Sagging Electric Conductors**, the procedure calls for comparing field sag against the matching sheet's 32°F final sag column. Each sheet's notes still apply. Primary and open-wire secondary are excluded from re-sagging even where there is a clearance violation. Primary calculations are available for reference only. The separate **Transmission Encroachment** section points to CS 04-610 for final tension. That sheet supplies no sag chart for the selector.
- **Communications.** Under **Principles of Re-Tensioning Communication Cables**, obvious over-sag is required. The procedure calls out heavy telco and CATV cables and treats **Midspan Ground Clearance** and **Comm-to-Comm Between Clearance** separately. Ground-clearance guidance depends on conditions including dead-end configuration and proposal-specific field-data exceptions. Between-clearance guidance depends on cable weight, the adjacent cable and whether a move creates another violation.

## Calculations

Enter the horizontal span length and the heights of the two attachments and the wire at the horizontal midpoint, using a common elevation datum. The average attachment height is the midpoint of the straight line joining the attachments. Existing sag is that average minus the measured wire height. The estimated final midpoint height is that same average minus reference sag. Check field feasibility and applicable clearances before relying on the estimate.

- **Power.** Use the nearest printed span row in the 32°F final-sag chart. Ties use the longer row, and exact matches use the printed row. The calculator shows the standard, ruling-span section, and row used without changing the entered span or interpolating a sag value. If the nearest row is printed twice, select the applicable ruling-span section. Positive spans under 100 ft use the 100 ft row and retain the entered span in the result. Spans above the chart maximum have no automatic result. A shaded 32°F cell gives a reference value and directs the user to regional Engineering Services. An ambiguous value gives no numerical result. The supplied long-span directive confirms the 300-ft #2 AAAC lookup of 7 ft 3 in under CS 04-601. The 32°F cell is shaded.
- **Communications.** The calculator includes the Full and Slack baseline tensions, total linear weights and bundle labels for the 23 wire specs in the supplied Katapult Mon Power Model export. The extracted baseline is 60°F with zero ice, wind and conductor constant. Equivalent records were combined, and each wire and tension case matched a single baseline. The full model export remains local. [Katapult model editor](https://www.katapultengineering.com/blog/new-model-editor)
- **Communications estimate.** For an actual span between model rows, linearly interpolate the horizontal tension. The estimate uses no extrapolation. With horizontal tension `H`, total weight per unit length `w`, horizontal span `L` and attachment elevation difference `Δh`, set `a = H/w`, `z = L/(2a)` and `q = Δh/(2a sinh(z))`. The vertical midpoint drop below the attachment chord is `2a × √(1+q²) × sinh²(z/2)`. This reduces to the standard catenary formula for level attachments. Screen for excess sag only when the field conditions are comparable. The estimate is a baseline comparison. Loaded clearances, structure capacity and field tension settings require separate engineering checks. [RUS Bulletin 1724E-152, catenary equation](https://www.rd.usda.gov/media/file/download/uep-bulletin-1724e-152.pdf#page=4) · [Katapult wire tension documentation](https://www.katapultengineering.com/blog/pole-loading-katapult-pro)

## Discrepancies and source limits

- No dedicated open-wire secondary sag sheet or gauge-to-chart mapping is listed in this range. The excluded category remains visible with its procedure reference. No bare-conductor or multiplex chart is assigned to it.
- The bare sheets for 336.4 AAC, 477 ACSR, 636 AAC and 795 AAC lack the bare-neutral application note present on CS 04-600–602. These four catalog entries show measured sag only when selected as a standalone neutral. CS 04-430.5 also shows a 336.4 AAC neutral as a multiplex assembly member.
- The procedure's heavy-conductor example names 336.4 ACSR. CS 04-604 covers 336.4 AAC. No 336.4 ACSR sag sheet appears in the audited range.
- The heavy-loaded tension printed in a sag sheet can differ from the value in CS 04-610. For example, the 150-ft ruling-span heading for #2 AAAC shows 1127 lb in CS 04-601, while CS 04-610 lists 1230 lb in the NESC final tension column. Each reference keeps its own published values.
- The CS 04-001 index spells the CS 04-626 code name “Nertina” while the sheet title block says “Neritina.” The selector identifies the assembly by size and neutral construction.
- The source sheets include unusual printed cells. CS 04-622 shows `14′-12″` in the 220-ft section at 249 ft, 32°F final. CS 04-624 shows `10′-93″` in the 220-ft section at 240 ft, 32°F final, and `17′-44″` in the 310-ft section at 320 ft, 70°F stringing. CS 04-638 shows `8′-78″` in the 310-ft section at 320 ft, 60°F stringing. CS 04-624 also prints 180 ft and 250 ft in two adjacent ruling-span sections. These entries are displayed as published. Confirm their intended meaning with FirstEnergy before relying on them.
