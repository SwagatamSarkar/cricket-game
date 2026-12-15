# Draw calls and triangles per ground (v8.26 build, roadmap item 6)

Measured 2026-12-15 with `tools/groundprof.cjs` (Standard quality, the Broadcast camera at the start of a ball, daylight default time of each ground, median of 8 frames, every pass counted). Counts repeat to within about 40 draw calls and 2% of triangles between runs. Kolkata failed its first load in this run; its row is from an earlier reading (962, 771,809). Sorted by draw calls.

The budget for dressing grounds: stay within 10% of the larger pilot (London or Kolkata: about 960 to 980 calls, about 770k triangles).

| Ground | City | Capacity / roof | Draw calls | Triangles | Geometries |
| --- | --- | --- | ---: | ---: | ---: |
| ahmedabad | Ahmedabad | huge / ring | 992 | 826,437 | 769 |
| london | London | large / canopy | 982 | 584,393 | 1082 |
| chennai | Chennai | large / partial | 978 | 703,057 | 1068 |
| adelaide | Adelaide | large / partial | 975 | 615,693 | 1027 |
| lahore | Lahore | huge / partial | 973 | 696,209 | 1101 |
| portelizabeth | Port Elizabeth | medium / canopy | 972 | 605,455 | 742 |
| colombo | Colombo | large / partial | 968 | 654,835 | 1023 |
| kolkata | Kolkata | huge / partial | 962 | 771,809 | 1181 |
| nottingham | Nottingham | large / canopy | 962 | 617,961 | 1104 |
| jaipur | Jaipur | large / partial | 961 | 665,273 | 1122 |
| manchester | Manchester | large / canopy | 960 | 618,897 | 1007 |
| mohali | Mohali | large / partial | 960 | 613,817 | 1067 |
| durban | Durban | large / ring | 958 | 665,723 | 1051 |
| birmingham | Birmingham | large / partial | 958 | 667,235 | 1004 |
| multan | Multan | large / partial | 952 | 598,733 | 1142 |
| bangalore | Bangalore | large / partial | 951 | 613,737 | 1048 |
| auckland | Auckland | large / partial | 949 | 613,641 | 1044 |
| sydney | Sydney | large / sails | 948 | 625,705 | 1007 |
| karachi | Karachi | huge / partial | 948 | 745,021 | 1061 |
| rawalpindi | Rawalpindi | large / partial | 947 | 605,857 | 1010 |
| dubai | Dubai | large / partial | 946 | 599,147 | 1029 |
| johannesburg | Johannesburg | large / partial | 946 | 669,035 | 1021 |
| dhaka | Dhaka | large / partial | 946 | 654,467 | 1052 |
| hyderabad | Hyderabad | huge / ring | 946 | 774,493 | 1022 |
| leeds | Leeds | large / canopy | 945 | 618,645 | 1005 |
| brisbane | Brisbane | large / partial | 944 | 702,737 | 1044 |
| singapore | Singapore | large / canopy | 944 | 660,609 | 1073 |
| portofspain | Port of Spain | large / canopy | 944 | 609,093 | 1055 |
| newdelhi | New Delhi | large / partial | 941 | 715,241 | 1105 |
| perth | Perth | huge / ring | 940 | 772,447 | 1009 |
| mumbai | Mumbai | huge / partial | 939 | 787,905 | 1019 |
| melbourne | Melbourne | huge / ring | 938 | 772,531 | 1000 |
| lucknow | Lucknow | large / ring | 938 | 677,785 | 1020 |
| bulawayo | Bulawayo | small / none | 927 | 400,579 | 993 |
| centurion | Centurion | medium / canopy | 926 | 600,203 | 972 |
| canberra | Canberra | medium / partial | 926 | 598,667 | 994 |
| eastlondon | East London | medium / canopy | 926 | 436,491 | 967 |
| hamilton | Hamilton | small / none | 926 | 402,467 | 979 |
| malahide | Malahide | small / none | 921 | 401,235 | 978 |
| guyana | Georgetown | medium / canopy | 919 | 423,591 | 1010 |
| bloemfontein | Bloemfontein | small / none | 917 | 400,481 | 987 |
| paarl | Paarl | small / none | 917 | 400,469 | 987 |
| harare | Harare | medium / canopy | 916 | 436,311 | 975 |
| barbados | Bridgetown | medium / canopy | 915 | 423,627 | 1040 |
| gwadar | Gwadar | small / none | 915 | 383,227 | 949 |
| sylhet | Sylhet | medium / none | 912 | 421,803 | 1029 |
| stlucia | Gros Islet | medium / canopy | 912 | 423,703 | 968 |
| basseterre | Basseterre | small / canopy | 911 | 390,695 | 962 |
| antigua | St John's | medium / canopy | 910 | 425,279 | 970 |
| dunedin | Dunedin | medium / partial | 909 | 440,603 | 926 |
| wellington | Wellington | medium / partial | 909 | 430,477 | 964 |
| dharamsala | Dharamsala | small / none | 908 | 392,777 | 948 |
| belfast | Belfast | small / none | 908 | 401,975 | 939 |
| southampton | Southampton | medium / canopy | 908 | 600,607 | 982 |
| bristol | Bristol | medium / canopy | 907 | 438,351 | 922 |
| maunganui | Mount Maunganui | small / none | 906 | 387,623 | 957 |
| queenstown | Queenstown | small / none | 906 | 387,847 | 950 |
| stvincent | Kingstown | small / none | 905 | 387,589 | 961 |
| napier | Napier | small / none | 905 | 401,919 | 919 |
| hongkong | Hong Kong | medium / partial | 904 | 696,145 | 961 |
| kingston | Kingston | medium / partial | 904 | 585,471 | 1000 |
| galle | Galle | small / none | 903 | 383,159 | 996 |
| glasgow | Glasgow | medium / canopy | 902 | 599,595 | 920 |
| chittagong | Chittagong | medium / partial | 902 | 646,677 | 932 |
| christchurch | Christchurch | small / none | 901 | 400,053 | 929 |
| darwin | Darwin | medium / canopy | 901 | 423,277 | 957 |
| toronto | Toronto | medium / partial | 901 | 658,109 | 912 |
| cardiff | Cardiff | medium / canopy | 900 | 600,807 | 1004 |
| durham | Durham | medium / none | 896 | 433,235 | 963 |
| capetown | Cape Town | medium / none | 895 | 595,363 | 908 |
| hobart | Hobart | medium / none | 895 | 432,975 | 973 |
| edinburgh | Edinburgh | small / none | 895 | 400,283 | 962 |

Range: 895 to 992 draw calls, 383,159 to 826,437 triangles.
