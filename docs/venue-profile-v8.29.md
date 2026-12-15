# Draw calls and triangles per ground (v8.29.0 build, roadmap item 6)

Measured 2026-12-15 with `FRAMES=8 node tools/groundprof.cjs` (Standard quality, the Broadcast camera at the start of a ball, each ground's default time, every pass counted). The change columns compare with `venue-profile-v8.26.md`. Counts repeat to within about 40 draw calls and 2% of triangles. Mohali's first reading (1161, from 2 frames) did not repeat: its row is from two re-runs (966 to 970). Sorted by draw calls.

## What it shows
- All 72 grounds are within 10% of the larger pilot: at most 1047 draw calls (Birmingham; London 989) and 828k triangles (Ahmedabad; Kolkata 772k).
- The typical ground barely changed since v8.26 (median +7 draw calls, about the same triangles).
- The biggest rises in draw calls are Glasgow, Southampton, Centurion, Birmingham, Cardiff, Manchester and Port of Spain (about +70 to +130), mostly grounds that gained a pavilion or clock tower. Cardiff, Glasgow and Centurion also lost 39k to 52k triangles.
- This counts what each ground asks the graphics chip to draw. It is not a frame rate: that needs the `L` overlay on the M2, and a real phone for item 19.

| Ground | City | Capacity / roof | Draw calls | Change | Triangles | Change | Geometries |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| birmingham | Birmingham | large / partial | 1047 | +89 | 631,751 | -35,484 | 1132 |
| centurion | Centurion | medium / canopy | 1040 | +114 | 560,993 | -39,210 | 1154 |
| manchester | Manchester | large / canopy | 1039 | +79 | 594,317 | -24,580 | 1093 |
| glasgow | Glasgow | medium / canopy | 1032 | +130 | 556,641 | -42,954 | 1101 |
| southampton | Southampton | medium / canopy | 1029 | +121 | 589,885 | -10,722 | 1061 |
| portofspain | Port of Spain | large / canopy | 1013 | +69 | 583,777 | -25,316 | 1138 |
| nottingham | Nottingham | large / canopy | 996 | +34 | 580,771 | -37,190 | 1190 |
| london | London | large / canopy | 989 | +7 | 584,871 | +478 | 1094 |
| cardiff | Cardiff | medium / canopy | 984 | +84 | 549,277 | -51,530 | 1180 |
| chennai | Chennai | large / partial | 983 | +5 | 691,595 | -11,462 | 1094 |
| adelaide | Adelaide | large / partial | 980 | +5 | 606,487 | -9,206 | 1038 |
| lahore | Lahore | huge / partial | 980 | +7 | 689,305 | -6,904 | 1112 |
| colombo | Colombo | large / partial | 974 | +6 | 666,697 | +11,862 | 1034 |
| mohali | Mohali | large / partial | 968 | +8 | 606,300 | -7,517 | 1077 |
| durban | Durban | large / ring | 966 | +8 | 664,461 | -1,262 | 1046 |
| jaipur | Jaipur | large / partial | 964 | +3 | 655,337 | -9,936 | 1130 |
| multan | Multan | large / partial | 963 | +11 | 604,069 | +5,336 | 1140 |
| canberra | Canberra | medium / partial | 960 | +34 | 575,491 | -23,176 | 1107 |
| rawalpindi | Rawalpindi | large / partial | 960 | +13 | 603,227 | -2,630 | 1021 |
| auckland | Auckland | large / partial | 959 | +10 | 606,495 | -7,146 | 1044 |
| bangalore | Bangalore | large / partial | 958 | +7 | 613,097 | -640 | 1058 |
| chittagong | Chittagong | medium / partial | 958 | +56 | 619,019 | -27,658 | 1069 |
| sydney | Sydney | large / sails | 957 | +9 | 615,749 | -9,956 | 1017 |
| kolkata | Kolkata | huge / partial | 956 | -6 | 772,157 | +348 | 1190 |
| karachi | Karachi | huge / partial | 956 | +8 | 728,023 | -16,998 | 1055 |
| hongkong | Hong Kong | medium / partial | 956 | +52 | 658,953 | -37,192 | 1069 |
| dhaka | Dhaka | large / partial | 956 | +10 | 655,195 | +728 | 1047 |
| kingston | Kingston | medium / partial | 954 | +50 | 562,741 | -22,730 | 1086 |
| leeds | Leeds | large / canopy | 953 | +8 | 619,743 | +1,098 | 1016 |
| dubai | Dubai | large / partial | 952 | +6 | 605,243 | +6,096 | 1039 |
| johannesburg | Johannesburg | large / partial | 952 | +6 | 668,715 | -320 | 1033 |
| portelizabeth | Port Elizabeth | medium / canopy | 952 | -20 | 582,483 | -22,972 | 1035 |
| hyderabad | Hyderabad | huge / ring | 952 | +6 | 774,485 | -8 | 1032 |
| brisbane | Brisbane | large / partial | 950 | +6 | 702,911 | +174 | 1054 |
| toronto | Toronto | medium / partial | 950 | +49 | 626,909 | -31,200 | 1017 |
| singapore | Singapore | large / canopy | 950 | +6 | 664,677 | +4,068 | 1065 |
| perth | Perth | huge / ring | 947 | +7 | 766,863 | -5,584 | 1019 |
| newdelhi | New Delhi | large / partial | 947 | +6 | 726,261 | +11,020 | 1115 |
| melbourne | Melbourne | huge / ring | 946 | +8 | 781,859 | +9,328 | 1010 |
| mumbai | Mumbai | huge / partial | 945 | +6 | 790,397 | +2,492 | 1029 |
| ahmedabad | Ahmedabad | huge / ring | 945 | -47 | 828,073 | +1,636 | 1024 |
| lucknow | Lucknow | large / ring | 943 | +5 | 674,829 | -2,956 | 1029 |
| bulawayo | Bulawayo | small / none | 934 | +7 | 401,147 | +568 | 1004 |
| eastlondon | East London | medium / canopy | 933 | +7 | 437,005 | +514 | 984 |
| wellington | Wellington | medium / partial | 929 | +20 | 431,919 | +1,442 | 982 |
| hamilton | Hamilton | small / none | 929 | +3 | 402,765 | +298 | 985 |
| malahide | Malahide | small / none | 926 | +5 | 401,565 | +330 | 988 |
| antigua | St John's | medium / canopy | 925 | +15 | 425,971 | +692 | 981 |
| paarl | Paarl | small / none | 925 | +8 | 400,829 | +360 | 1006 |
| bloemfontein | Bloemfontein | small / none | 923 | +6 | 400,831 | +350 | 1002 |
| gwadar | Gwadar | small / none | 922 | +7 | 383,729 | +502 | 960 |
| stlucia | Gros Islet | medium / canopy | 921 | +9 | 424,455 | +752 | 958 |
| harare | Harare | medium / canopy | 921 | +5 | 436,655 | +344 | 984 |
| sylhet | Sylhet | medium / none | 919 | +7 | 422,363 | +560 | 1040 |
| basseterre | Basseterre | small / canopy | 918 | +7 | 391,209 | +514 | 947 |
| darwin | Darwin | medium / canopy | 917 | +16 | 423,951 | +674 | 952 |
| guyana | Georgetown | medium / canopy | 917 | -2 | 423,893 | +302 | 985 |
| galle | Galle | small / none | 915 | +12 | 384,565 | +1,406 | 1031 |
| maunganui | Mount Maunganui | small / none | 915 | +9 | 388,195 | +572 | 944 |
| belfast | Belfast | small / none | 915 | +7 | 402,365 | +390 | 950 |
| barbados | Bridgetown | medium / canopy | 914 | -1 | 423,855 | +228 | 1014 |
| napier | Napier | small / none | 914 | +9 | 402,443 | +524 | 940 |
| dunedin | Dunedin | medium / partial | 914 | +5 | 440,975 | +372 | 935 |
| dharamsala | Dharamsala | small / none | 913 | +5 | 393,125 | +348 | 957 |
| queenstown | Queenstown | small / none | 913 | +7 | 388,283 | +436 | 961 |
| stvincent | Kingstown | small / none | 913 | +8 | 388,189 | +600 | 946 |
| bristol | Bristol | medium / canopy | 912 | +5 | 438,733 | +382 | 931 |
| hobart | Hobart | medium / none | 911 | +16 | 433,827 | +852 | 975 |
| christchurch | Christchurch | small / none | 906 | +5 | 400,417 | +364 | 938 |
| durham | Durham | medium / none | 903 | +7 | 433,833 | +598 | 974 |
| capetown | Cape Town | medium / none | 902 | +7 | 595,811 | +448 | 919 |
| edinburgh | Edinburgh | small / none | 900 | +5 | 400,659 | +376 | 971 |
