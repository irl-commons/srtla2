# SRTLA2 Implementations

- **As of** 27 December 2026

## Abstract

This page shows how programs implement SRTLA version 2 and where they differ from the rules of [the standard](../). A rule name such as [REG-05](../#REG-05) leads to the rule in the standard.

## About This Page

SRTLA was created by the BELABOX project. This page is an independent description by IRL Commons. Neither BELABOX nor the author of any other program has written, published or approved it. A statement on this page is not a judgment about a program. If a sentence names some programs, it does not describe the others.

Statements about a program come from its source code at the commit in Section 1 or Section 6, or from a test of the running program. Section 10 lists the tested builds that differ. Table 4 and Section 9 have their own sources. The dates are commit dates, not author dates, in UTC.

This page is based on two kinds of work:

- **Automated tests:** The tests in <https://github.com/irl-commons/srtla2-tests> were written from the rules of the standard alone, as listed in [requirements.json](../registry/requirements.json). For each trial, they restart the program and send it SRT and SRTLA2 datagrams. They use three trials per case, with builds of the commits in Section 1 or of the older ones named in Section 10, and write one verdict per program, role and rule to results.json.
- **Notes on the source code:** For every statement about source code, [programs.json](programs.json), [srt-libraries.json](srt-libraries.json), [differences.json](differences.json) and [evidence.json](evidence.json) give the commit and the exact lines.

Corrections go to <https://github.com/irl-commons/srtla2/issues>. Please name the program, the commit and the line.

## 1. Programs

irlserver (C++) and CERALIVE (C++) have the same receiver, except for what happens when the SRT endpoint is lost. This page calls that receiver irlserver, but Table 16 lists it under irlserver (C++). In Section 3.4, irlserver means only the receiver of irlserver (C++). The sender of CERALIVE (C++) is named only in Section 1, Section 4.1 and Section 6.

OpenIRL publishes two receivers. The one called OpenIRL here is a program of its own, from the repository OpenIRL/srtla. OpenIRL archived that repository in December 2026 and marked the program as outdated, replaced by OpenIRL Relay. OpenIRL (library) is a part of its SRT library, from the repository OpenIRL/srt. A program that uses this library turns it on with the socket option SRTO_SRTLA. OpenIRL Relay is such a program, built with OpenIRL (library) at the commit listed for the library, so the two have the same receiver. This page calls that receiver OpenIRL (library). openirl-srt is a changed copy of OpenIRL (library).

| Program | Role | Language | License | Commit | Date |
| --- | --- | --- | --- | --- | --- |
| BELABOX | both | C | AGPL-3.0-or-later | [37862da3d0](https://github.com/BELABOX/srtla/tree/37862da3d0c13b46956efd3f88877053293d97d6) | 2025-04-05 |
| OpenIRL (library) | receiver | C++ | AGPL-3.0-only | [9be77b5f2e](https://github.com/OpenIRL/srt/tree/9be77b5f2e074e7c05f9a068e4068ea8e22913b3) | 2026-12-05 |
| MediaMTX branch | receiver | Go | MIT | [f3d4b760cb](https://github.com/thejoeejoee/mediamtx/tree/f3d4b760cb873cef6573b2a1beec19bf774294af) | 2026-12-23 |
| Moblin | both | Swift | MIT | [d7460406c1](https://github.com/eerimoq/moblin/tree/d7460406c1c9ee0f437585469c5dc42e323f81f0) | 2026-12-26 |
| polyemesis | receiver | Go | MIT | [ea5cd44bbc](https://github.com/rainmanjam/polyemesis/tree/ea5cd44bbc20d0d75574d460b4868915c36534b0) | 2026-12-23 |
| srtla-rs (yannismate) | receiver | Rust | MIT | [a11a8c70f9](https://github.com/yannismate/srtla-rs/tree/a11a8c70f9a957c6d6e1a74551fd2e884c350236) | 2025-01-15 |
| sls-srtla | receiver | Rust | MIT | [f1ad125dc6](https://github.com/AlexanderWagnerDev/sls-srtla/tree/f1ad125dc6e61ac804b00c83f053f6c9834462b9) | 2026-12-26 |
| freewheel | both | Rust | MIT | [b7edf64e66](https://github.com/voila-voila-dev/freewheel/tree/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72) | 2026-11-25 |
| srt-sender | both | Kotlin and Python | none declared | [cc8758984a](https://github.com/dudcn/srt-sender/tree/cc8758984afc32812705987639bdbaf89321d63c) | 2026-12-16 |
| gst-plugin-srtla | sender | Rust | MIT | [930eea3b41](https://github.com/ARV-Live/gst-plugin-srtla/tree/930eea3b4178b04ee4ce50cf865f09599433a778) | 2026-08-07 |
| fullbars | sender | Kotlin | Apache-2.0 | [07d053bc68](https://github.com/AnnabelleChimpton/fullbars/tree/07d053bc687094577dcd59ff61af4e1de69ea07d) | 2026-12-20 |
| Bondcast | sender | Kotlin | none declared | [aee5e5d339](https://github.com/i30mb1/Bondcast/tree/aee5e5d3398270df163cd203b1130f61fdc62c5b) | 2026-12-26 |
| Brix | sender | Kotlin | GPL-3.0 | [08ef996b1a](https://github.com/0rb1ta/Brix/tree/08ef996b1a9b035a280545c4ebf51db5666b5b5d) | 2026-12-17 |
| meta-stream | sender | Kotlin and Swift | none declared | [89cfc72ced](https://github.com/saeedkolivand/meta-stream/tree/89cfc72cedf006c4f6749b59df2024995a685f30) | 2026-12-23 |

Table 1: Separate code bases

| Program | Role | Based on | License | Commit | Date |
| --- | --- | --- | --- | --- | --- |
| irlserver (C++) | both | BELABOX by way of IRLToolkit and OpenIRL | AGPL-3.0-or-later | [877dc16e36](https://github.com/irlserver/srtla/tree/877dc16e36d3fef421f9cffd345b54a526020732) | 2026-10-26 |
| CERALIVE (C++) | both | irlserver (C++) | AGPL-3.0-or-later | [1672d65907](https://github.com/CERALIVE/srtla/tree/1672d65907be355331339b6ed5efde2bd4d4419a) | 2026-12-25 |
| OpenIRL | receiver | BELABOX by way of IRLToolkit | AGPL-3.0-or-later | [2b19d400d8](https://github.com/OpenIRL/srtla/tree/2b19d400d88f2a35ad225d2ea048c04335e69803) | 2026-06-30 |
| openirl-srt | receiver | OpenIRL (library) | AGPL-3.0-only | [f117b01ce8](https://github.com/AlexanderWagnerDev/openirl-srt/tree/f117b01ce87118c3b17028f1df62254962fd8818) | 2026-11-09 |
| go-irl | receiver | irlserver (C++), port to Go | AGPL-3.0 | [b4220a8bff](https://github.com/e04/go-irl/tree/b4220a8bff63983c474afface19d2ab360ea7711) | 2026-12-26 |
| go-srtla | receiver |  | AGPL-3.0 | [8a3b55ba56](https://github.com/e04/go-srtla/tree/8a3b55ba562891ddc6d272cb015e136035bbffc8) | 2026-02-16 |
| NexusIRL | both | Moblin, port to Kotlin | MIT | [c291e4ea14](https://github.com/mesmerize08/NexusIRL/tree/c291e4ea14246a947fbff6b2ccd093edac7e15d0) | 2026-11-15 |
| IRL Stream | sender | Moblin, port to Kotlin | MIT | [3e0f571191](https://github.com/Roamery/irlstream/tree/3e0f57119166c3d84e336b7b1d3390eb449681dd) | 2026-12-26 |
| irlserver (Rust) | sender | BELABOX, rewritten in Rust | MIT | [2474ac4f03](https://github.com/irlserver/srtla_send/tree/2474ac4f031ccd7d707b04efe261385ba029eb2f) | 2026-12-23 |
| CERALIVE (Rust) | sender | irlserver (Rust) | MIT | [ca92f0cf3d](https://github.com/CERALIVE/srtla-send-rs/tree/ca92f0cf3ddbdd154d90faab53501abcec0f878a) | 2026-12-19 |
| IRLToolkit | both | BELABOX | AGPL-3.0-or-later | [f138fb424d](https://github.com/IRLToolkit/srtla/tree/f138fb424d9239bc0fe70609c6f43e4963486499) | 2023-10-02 |
| Gussy | both | BELABOX, older sender | AGPL-3.0-or-later | [607e7f0aab](https://github.com/Gussy/srtla/tree/607e7f0aabca62a23f620eb23314415cec5e3666) | 2023-04-14 |
| sanlega | both | BELABOX | AGPL-3.0-or-later | [8fab77e991](https://github.com/sanlega/srtla/tree/8fab77e99152fa11f8b55fecd03d31c4afe6e596) | 2026-01-24 |
| srtla-windows | both | BELABOX | AGPL-3.0-or-later | [7037f9980d](https://github.com/abdulkadirozyurt/srtla-windows/tree/7037f9980dd8c5eecb308978734a3263ad090f14) | 2025-09-24 |
| dimadesu | sender | BELABOX | AGPL-3.0-or-later | [b81ceb604e](https://github.com/dimadesu/srtla/tree/b81ceb604e5d848aa1e6cf2157114f4cf9708b9b) | 2026-07-24 |
| Bond Bunny | sender | dimadesu, Android wrapper | AGPL-3.0 | [52e4415959](https://github.com/dimadesu/bond-bunny/tree/52e441595990712c3c668b38c27b797caf3337ce) | 2026-12-26 |
| perhost-srtla-send | sender | Bond Bunny and dimadesu | AGPL-3.0 | [8c06d37344](https://github.com/bry4ns/perhost-srtla-send/tree/8c06d37344132e5adecf25a9401ca05fedb3c323) | 2026-10-13 |
| srtla-win | both | BELABOX by way of IRLToolkit | AGPL-3.0-or-later | [d729d139ff](https://github.com/manueldev/srtla-win/tree/d729d139ffaaf9c820dd5a5032be5badc5b093c8) | 2025-05-20 |
| srtla-oracle | both | irlserver (C++) | AGPL-3.0-or-later | [2de6dbb8f9](https://github.com/paraisospelosul/srtla-oracle/tree/2de6dbb8f99e322bb429df9b2b45f4f9425ead76) | 2026-04-05 |
| ctrlirl-obs-srtla-source | receiver | irlserver (C++) | AGPL-3.0 | [b7408f8ba9](https://github.com/majklovec/ctrlirl-obs-srtla-source/tree/b7408f8ba9c5e175a028c7be4f1a8c48cec215c6) | 2026-12-11 |
| avixes | receiver | go-irl | AGPL-3.0 | [8ed2832a20](https://github.com/avixes/srtla-receiver/tree/8ed2832a201ca3bd50368dd16da37c7a88948057) | 2026-11-19 |
| srtla-output-plugin | sender | irlserver (Rust) | MIT | [a2a5984d81](https://github.com/matiaspl/srtla-output-plugin/tree/a2a5984d81e6757b6757a3e77e207874c75ace08) | 2026-11-06 |
| openstreambox (Rust) | sender | same commit as CERALIVE (Rust) | MIT | [ca92f0cf3d](https://github.com/openstreambox/srtla-send-rs/tree/ca92f0cf3ddbdd154d90faab53501abcec0f878a) | 2026-12-19 |
| openstreambox (Rust, v4.2.0-osb2) | sender | CERALIVE (Rust) | MIT | [2cf38b8095](https://github.com/openstreambox/srtla-send-rs/tree/2cf38b809570f676c5423066e8a0e4d634edda8b) | 2026-11-30 |
| openstreambox (Rust, branch) | sender | openstreambox (Rust) | MIT | [9ea1ee54ef](https://github.com/openstreambox/srtla-send-rs/tree/9ea1ee54ef21f377246c442b85ca2cd2cb08be71) | 2026-11-23 |
| bloodbond | sender | irlserver (Rust), rewritten in Blood | MIT | [9f415b446d](https://github.com/irlserver/bloodbond/tree/9f415b446d2d77788b3acdc535010f2508fb6994) | 2026-12-23 |
| openstreambox (Moblin) | both | Moblin | MIT | [b0ec12635b](https://github.com/openstreambox/moblin/tree/b0ec12635b00abdf20ac886979759b854b1b2218) | 2026-12-23 |
| swae | both | Moblin | GPL-3.0 | [60f548e683](https://github.com/swaedev/swae/tree/60f548e683961cb29d55d08f0ebbc0cd0212d880) | 2025-09-18 |

Table 2: Programs based on another one

| Program | Role | Starts or embeds | License | Commit | Date |
| --- | --- | --- | --- | --- | --- |
| MIXbox | receiver | BELABOX by default | MIT | [66ebc2556c](https://github.com/Appulavue/MIXbox/tree/66ebc2556c1d467eda7a52490d18f44659244188) | 2026-12-02 |
| OpenIRL Relay | receiver | OpenIRL (library) | PolyForm Perimeter 1.0.1 | [69a8a6119f](https://github.com/OpenIRL/openirl-relay/tree/69a8a6119f40c8065b099377fab739e1c916816b) | 2026-12-24 |
| RatoNet | both | any srtla_send and srtla_rec | MIT | [5c3deb9802](https://github.com/Captando/RatoNet/tree/5c3deb9802eb3cd9880b7b3f25f2024fed3fa74f) | 2026-12-13 |
| eirl-encoder | sender | irlserver (Rust) or BELABOX | Apache-2.0 | [4844d2e60c](https://github.com/enhanced-irl/eirl-encoder/tree/4844d2e60c8ad5687e4c361e77eba7df3fa1224e) | 2026-11-05 |
| openirl (halveknots) | both | any srtla_send and srtla_rec | MIT OR Apache-2.0 | [c532a758f8](https://github.com/halveknots-llc/openirl/tree/c532a758f8a9a74fd394cd57e5488da334965ae9) | 2026-12-20 |
| obs-srtla-sender-plugin | sender | /usr/bin/srtla_send | GPL-3.0 | [a6bf645c83](https://github.com/CERALIVE/obs-srtla-sender-plugin/tree/a6bf645c831338f9c7845bd0e18daf4c0a86071e) | 2026-06-11 |
| LifeStreamer | sender | Bond Bunny | GPL-3.0 | [edb7bb4713](https://github.com/dimadesu/LifeStreamer/tree/edb7bb4713cdf959e062129e7107a29c2544508b) | 2026-12-27 |
| moblink-rust | relay | none, relays UDP packets | MIT | [39b6e5bca5](https://github.com/datagutt/moblink-rust/tree/39b6e5bca5f473f5df2debb915d9a7bfd4ec155e) | 2026-12-26 |

Table 3: Programs without SRTLA2 packet code of their own

The license is that of the SRTLA2 code. The rest of the library that OpenIRL (library) belongs to is under MPL-2.0. OpenIRL Relay is source-available under PolyForm Perimeter 1.0.1, and its files that check licenses and plugin signatures are under Elastic-2.0. The Android app of fullbars is under GPL-3.0-or-later, and the plugin around the sender in srtla-output-plugin under GPL-2.0-or-later. According to its Cargo file, gst-plugin-srtla is under MIT OR Apache-2.0, while its LICENSE file is MIT. According to its README, ctrlirl-obs-srtla-source is under AGPL-3.0, but it has no LICENSE file.

The role is that of the examined code, and "both" means sender and receiver. "Based on" names a program. The code can come from an older version of it than the one listed here. The repository of dimadesu also contains a receiver, which is not covered here. srt-sender has two receivers. This page describes the one with a window, and names the other one the command-line receiver of srt-sender. ctrlirl-obs-srtla-source got its name in December 2026. Its repository was called obs-srtla-input-plugin before.

The sender of irlserver (C++) reads its clock for link selection and timers inside assertions. Its default build type leaves assertions out. This page describes the sender with assertions. CERALIVE (C++) reads the clock outside of assertions.

The programs in Table 3 have no SRTLA2 packet code of their own. moblink-rust starts no SRTLA2 program. It relays UDP packets between a spare device and a sender.

| Program | Commit | Date |
| --- | --- | --- |
| IRL4YOU Cam | [4c8e8d593b](https://github.com/IRL4YOU/IRL4YOU-Cam/tree/4c8e8d593bd25c59bc2337bb290c6b886ad8963f) | 2026-12-26 |
| LOLSIRL | [29da7e84dd](https://github.com/LOLSIRL/LOLSIRL/tree/29da7e84dde2578dd84fbb4f5c392b0ec69568f8) | 2026-11-30 |
| pocketSRT | [54dac1578d](https://github.com/romestylez/pocketSRT/tree/54dac1578de7a663906900c85cf9c548c6494406) | 2026-10-22 |
| swae (2026) | [6162138e4a](https://github.com/suhailsaqan/swae/tree/6162138e4a9496e2f7663286623962fa34183aae) | 2026-11-29 |

Table 4: Programs without published source code

The programs in Table 4 are not covered, because their repositories contain no source code of the program. According to their own pages, the programs send SRTLA. swae in Table 2 is an older program with published source.

## 2. Test results

The tests are in <https://github.com/irl-commons/srtla2-tests> at commit [628b0f4b9a](https://github.com/irl-commons/srtla2-tests/tree/628b0f4b9a80580488484dadc8b3e6779b56ba68). For some programs, they ran an older commit than the one in Section 1 (see Section 10).

| Rule | Level | BELABOX | irlserver | CERALIVE (C++) | OpenIRL | go-irl | go-srtla | MediaMTX branch | Moblin | NexusIRL | polyemesis | srtla-rs (yannismate) | freewheel | srtla-windows | OpenIRL Relay |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [ACK-01](../#ACK-01) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [ACK-02](../#ACK-02) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | fail | pass | pass | pass |
| [ACK-05](../#ACK-05) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [ACK-06](../#ACK-06) | SHOULD | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [ACK-07](../#ACK-07) | SHOULD | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [DATA-02](../#DATA-02) | MUST | pass | pass | pass | pass |  | pass |  | pass | pass | pass | pass | pass | pass |  |
| [DATA-03](../#DATA-03) | MUST | pass | pass | pass | pass |  | pass |  | pass | pass | pass | pass | pass | pass |  |
| [DATA-06](../#DATA-06) | SHOULD NOT | pass | pass | pass | pass |  | pass |  | pass | pass | pass | pass | pass | pass |  |
| [ERR-01](../#ERR-01) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [ERR-02](../#ERR-02) | SHOULD | pass | pass | pass | pass |  | pass |  | not followed | not followed | pass | pass | pass | pass |  |
| [EXT-04](../#EXT-04) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [FMT-01](../#FMT-01) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [FMT-02](../#FMT-02) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [FMT-04](../#FMT-04) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [FMT-05](../#FMT-05) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [FMT-06](../#FMT-06) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by ACK-02 | pass | pass | pass |
| [FMT-07](../#FMT-07) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by KA-02 | pass | pass | pass |
| [FMT-08](../#FMT-08) | SHOULD NOT | pass | pass | pass | pass | pass | pass | pass | not followed | not followed | pass | pass | pass | pass | pass |
| [KA-02](../#KA-02) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | fail | pass | pass | pass |
| [KA-03](../#KA-03) | SHOULD | pass | pass | pass | pass | pass | pass | not followed | pass | pass | pass | blocked by KA-02 | pass | pass | pass |
| [OPS-02](../#OPS-02) | MUST | pass | pass | pass | pass |  | pass |  | pass | pass | pass | pass | pass | pass |  |
| [REG-05](../#REG-05) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-07](../#REG-07) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-08](../#REG-08) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-09](../#REG-09) | SHOULD | pass | pass | pass | pass | pass | pass | pass | not followed | not followed | pass | pass | pass | pass | pass |
| [REG-10](../#REG-10) | SHOULD | pass | pass | pass | pass | pass | pass | pass | not followed | not followed | pass | pass | pass | pass | pass |
| [REG-16](../#REG-16) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-17](../#REG-17) | SHOULD | pass | pass | pass | pass | pass | pass | pass | inconclusive | pass | pass | pass | pass | pass | pass |
| [SEC-06](../#SEC-06) | MUST | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) | recorded only (answered: 2000, 2000, 2000) |
| [SEC-07](../#SEC-07) | SHOULD NOT | pass | not followed | not followed | not followed | pass | pass | pass | pass | pass | pass | inconclusive | pass | pass | not followed |
| [TMO-01](../#TMO-01) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | inconclusive | pass | pass | pass |
| [TMO-03](../#TMO-03) | MUST NOT | pass | pass | pass | pass |  | pass |  | pass | pass | pass | fail | pass | pass |  |
| [TMO-04](../#TMO-04) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [TMO-05](../#TMO-05) | SHOULD NOT | pass | pass | pass | not followed | pass | not followed | pass | pass | pass | pass | pass | pass | pass | pass |
| [TMO-06](../#TMO-06) | SHOULD NOT | pass | not followed | not followed | not followed | pass | not followed | pass | pass | pass | pass | pass | pass | pass | not followed |
| [TMO-07](../#TMO-07) | SHOULD | pass | pass | pass | pass | pass | pass | pass | pass | pass | pass | blocked by KA-02 | pass | pass | pass |

Table 5: Receivers

| Rule | Level | BELABOX | Moblin | freewheel | irlserver (Rust) | CERALIVE (Rust) | gst-plugin-srtla | srtla-windows | Bond Bunny | openstreambox (Rust, v4.2.0-osb2) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [DATA-01](../#DATA-01) | SHOULD | pass | inconclusive | pass | not followed | not followed |  | pass | pass | not followed |
| [DATA-04](../#DATA-04) | MUST | pass | pass | pass | pass | pass |  | pass | pass | pass |
| [DATA-05](../#DATA-05) | MUST NOT | pass | pass | pass | pass | pass |  | pass | pass | pass |
| [DATA-07](../#DATA-07) | SHOULD NOT | not followed | pass | not followed | not followed | not followed |  | not followed | not followed | not followed |
| [ERR-03](../#ERR-03) | SHOULD | not followed | not followed | not followed | pass | pass | pass | not followed | not followed | pass |
| [EXT-04](../#EXT-04) | MUST NOT | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [FMT-03](../#FMT-03) | MUST | pass | inconclusive | pass | pass | pass | pass | pass | pass | pass |
| [KA-01](../#KA-01) | MUST NOT | pass | pass | pass | pass | pass |  | pass | pass | pass |
| [KA-06](../#KA-06) | SHOULD | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [OPS-02](../#OPS-02) | MUST | pass | pass | pass | pass | pass |  | pass | pass | pass |
| [REG-01](../#REG-01) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-02](../#REG-02) | MUST | pass | inconclusive | pass | inconclusive | inconclusive | pass | inconclusive | pass | fail |
| [REG-03](../#REG-03) | MUST | pass | pass | pass | pass | pass | pass | pass | pass | pass |
| [REG-06](../#REG-06) | SHOULD | pass | pass | pass | not exercised | not exercised | not exercised | pass | pass | not exercised |
| [REG-11](../#REG-11) | MUST NOT | pass | pass | pass | pass | pass |  | pass | pass | pass |
| [REG-12](../#REG-12) | SHOULD | not exercised (exited after 22.8 s) | pass | not exercised (exited after 22.6 s) | pass | pass |  | not exercised (exited after 23.1 s) | inconclusive | pass |
| [REG-14](../#REG-14) | SHOULD | pass | pass | not followed | pass | pass | inconclusive | pass | pass | pass |
| [REG-18](../#REG-18) | SHOULD | pass | pass | pass | pass | pass | pass | not exercised (exited after 23.0 s) | pass | pass |
| [REG-19](../#REG-19) | SHOULD NOT | pass | pass | not followed | not followed | not followed | not followed | pass | pass | not followed |
| [SEC-03](../#SEC-03) | SHOULD | not followed | pass | pass | not followed | not followed |  | not followed | not followed | not followed |

Table 6: Senders

### 2.1. How to read the results

Each cell shows how one program did on one rule. An empty cell means there is no result for that rule. When the tests could not tell whether a program follows a rule, the cell shows why:

- Not observable: everything the tests could check passed, but the rest of the rule can't be checked by watching the network traffic.
- Not exercised: the program never got into the situation the rule is about, or it exited first. If it exited, the cell shows after how many seconds (the earliest exit).
- Blocked by <rule>: the tests for this rule build on <rule>. The program failed <rule>, so they had nothing to check.
- Recorded only ([SEC-06](../#SEC-06)): the numbers of the limit are up to the receiver. This row shows how many of 2000 REG2 got an answer.
- Inconclusive: the tests could not tell, for another reason.

The result "not followed" of MediaMTX branch is from the older commit that the tests ran. At the commit listed on this page, it returns the bytes of the KEEPALIVE.

The DATA-07 result of irlserver (Rust) is from the older commit that the tests ran. At the commit listed on this page, it ignores a REG3 or REG_ERR that it does not expect.

OpenIRL Relay accepts SRT data packets only on an SRT connection, so the tests open one for each group.

All results come from one test run, and each test case runs three times. Some results can change from one run to the next. The full results are in [results.json](results.json), and the reasons are in [labels.json](labels.json).

SHOULD and SHOULD NOT mark recommendations, and a program can have good reasons not to follow them. For these rules, the tables show "not followed" instead of "fail".

## 3. Receivers

If a cell of a table in this section is empty, this page has no information about it.

| Receiver | Link is dead after | Maximum links per group | Maximum number of groups | Group without links is removed |
| --- | --- | --- | --- | --- |
| BELABOX | more than 10 s | 8 | 200 | when older than 10 s |
| irlserver | more than 15 s | 16 | 200, then the oldest group that has no links and never had SRT traffic is removed | when older than 5 s, or older than 30 s if it has had SRT traffic |
| OpenIRL | more than 4 s | 16 | 200, then the oldest group that has no links and never had SRT traffic is removed | when older than 4 s |
| OpenIRL (library) |  | 16 | 200, then the oldest group that has no links and never had SRT traffic is removed | when older than 4 s and without an SRT connection |
| openirl-srt |  | 16 | 200, then the oldest group that has no links and never had SRT traffic is removed |  |
| go-irl | 15 s or more | 16 | 200 | when older than 30 s |
| go-srtla | 4 s or more | 16 | 200 | when older than 4 s |
| MediaMTX branch | more than 10 s | 8 | 200 | at once, or when the group is idle for more than 10 s |
| Moblin | 10 s or more | no limit | no limit | when older than 10 s |
| NexusIRL | 10 s or more | no limit | no limit | when older than 10 s |
| polyemesis | more than 10 s | 8 | 200, and a rate limit per IP address | after more than 10 s without links |
| srtla-rs (yannismate) | 10 s or more | no limit | no limit | at once |
| sls-srtla | 10 s or more by default | 32 by default | 1024 by default, then a pending group is removed | at once |
| freewheel | more than 10 s | 8 | 200 | when older than 10 s |
| srt-sender | more than 10 s | 8 | 200 | when older than 10 s |

Table 7: Timers and limits of receivers

The check for dead links runs every 3 s in BELABOX, irlserver, OpenIRL, go-irl, go-srtla, Moblin, NexusIRL, freewheel and srt-sender. It runs every 1 s in MediaMTX branch and polyemesis, and every 5 s in srtla-rs (yannismate). In sls-srtla it runs at least every 100 ms. So in most receivers a link can live a few seconds longer than the time in the table.

In BELABOX, irlserver, OpenIRL, go-irl, go-srtla, Moblin, NexusIRL, freewheel and srt-sender the age of a group counts from its creation. A group that has run for a minute is therefore removed in the first check that finds no links. In polyemesis the time counts from the moment the last link was removed. MediaMTX branch, srtla-rs (yannismate) and sls-srtla remove a group in the check that removes its last link. MediaMTX branch also removes a group, with its links, when more than 10 s have passed since the last KEEPALIVE, new registration or SRT datagram of 16 bytes or more in that group.

| Receiver | Padding of short SRTLA2 packets | KEEPALIVE answer | Own KEEPALIVE | SRT NAK goes to | Second REG1 from the same address before a REG2 |
| --- | --- | --- | --- | --- | --- |
| BELABOX | none | same bytes | none | last link | REG_ERR |
| irlserver | to 32 bytes | same bytes, padded | 32 bytes about every 3 s | all links | REG_ERR |
| OpenIRL | to 32 bytes | same bytes, padded | 32 bytes, only to a link that came back after silence | all links | REG_ERR |
| OpenIRL (library) | to 32 bytes | same bytes, padded | 32 bytes, about once a second for 5 s to a link that came back after more than 4 s of silence | two links |  |
| openirl-srt | to 32 bytes |  | 32 bytes, only to a link that came back after silence | two links |  |
| go-irl | none | same bytes | 2 bytes about every 3 s | all links | REG_ERR |
| go-srtla | none | same bytes | none | all links | REG_ERR |
| MediaMTX branch | none | same bytes | none | last link | REG_ERR |
| Moblin | none | same bytes | none | all links | REG2 for a second group |
| NexusIRL | none | same bytes | none | all links | REG2 for a second group |
| polyemesis | none | same bytes | none | last link | REG_ERR, or REG2 for another Sender ID |
| srtla-rs (yannismate) | none | 2 bytes, only to the 2-byte form | none | last link | REG_ERR |
| sls-srtla | none | same bytes, only to one of 2, 10, 32 or 38 bytes | none | all links | REG2 for a new group that replaces the first one |
| freewheel | none | same bytes | none | last link | REG_ERR |
| srt-sender | none | same bytes | none | last link | REG2 for a second group |

Table 8: Answers of receivers

"Last link" is the link that was used last.

### 3.1. Registration

MediaMTX branch and srtla-rs (yannismate) make the address of the REG1 a link at once. The group still stays pending until a REG2 arrives. In sls-srtla the address of the REG1 becomes a link when an SRT data packet comes from it, even without a REG2. Moblin and NexusIRL look only at the address: a registered link gets REG3 for any REG2 and no answer to REG1.

When a REG2 comes from an address that has sent REG1 for another group, BELABOX, irlserver, OpenIRL, go-irl, go-srtla and freewheel answer with REG_ERR. So do MediaMTX branch and srtla-rs (yannismate), where the address is already registered in the group of that REG1. OpenIRL (library), polyemesis, Moblin, NexusIRL, srt-sender and sls-srtla accept the link. In polyemesis the two REG1 need different Sender IDs, since it refuses a second group with the same one.

A repeated REG2 counts as activity on the link in MediaMTX branch, polyemesis, Moblin, NexusIRL and the receivers based on Moblin. It does not count in BELABOX, irlserver, OpenIRL, OpenIRL (library), go-irl, freewheel, srt-sender, srtla-rs (yannismate) and sls-srtla. In MediaMTX branch it refreshes the link but not the group.

Limits against too many groups:

- When the maximum number of groups is reached and Table 7 allows no removal, irlserver, OpenIRL and OpenIRL (library) answer REG_ERR. sls-srtla gives no answer.
- irlserver refuses REG1 for 60 seconds from an IP address with 5 failed SRT connections within 60 seconds. A connection has failed if the SRT endpoint rejects the handshake, or sends an SRT SHUTDOWN packet before the first SRT ACK. The failure counts against the IP address that the return traffic of the group goes to at that moment.
- polyemesis allows 4 REG1 packets at once and 2 more per second from one IP address. sls-srtla by default allows 16 at once and 8 more per second. Both drop the rest without an answer.

### 3.2. Data

Moblin and NexusIRL collect SRT data packets and pass them on when a data packet arrives more than 25 ms after they last passed packets on, so the last packets of a stream can stay in the program. If a datagram of fewer than 32 bytes goes to a single link, irlserver pads it with zero bytes to 32 bytes.

OpenIRL (library) and openirl-srt send an SRT NAK to at most two links. One of them is the link that SRT traffic came in on last, or that joined last, if it is still registered.

Moblin and NexusIRL, when used as receivers, pass each SRT NAK to all links. They also keep a list of missing packets. A timer of 100 ms sends it as an extra SRT NAK on the link that was used last, if packets are missing.

irlserver limits repeated SRT NAK packets that come from the sender. Two of them count as the same if a hash of the bytes after the SRT header, at most the first 128, is the same. It drops a copy that arrives less than 100 ms after the last one it passed on. Later it passes one more copy, and then none for the life of the group. sls-srtla drops an SRT NAK packet from the SRT endpoint if the same packet, of at most 512 bytes, came less than 10 ms before.

srtla-rs (yannismate) writes the first four bytes of an SRTLA ACK in another order than the standard: the packet starts with 00 00 91 00. It still has 10 entries. Tests of the running program showed this too. By the rules of the standard, such a datagram is SRT data.

A datagram of 16 bytes or more with an unassigned type from 0x9000 to 0x9FFF on a registered link goes to the SRT endpoint in BELABOX, irlserver and OpenIRL. MediaMTX branch and OpenIRL (library) drop it. sls-srtla drops it up to type 0x92FF, and passes on the later types. srt-sender passes on all types except 0x9F10, which its own sender uses for information about a link.

OpenIRL (library) and openirl-srt do not wait for 10 packets before they send an SRTLA ACK. They also send one when the oldest packet has waited 10 ms, with 1 to 10 entries.

### 3.3. KEEPALIVE

srtla-rs (yannismate) does not always return the first 10 bytes of a KEEPALIVE. It answers only the 2-byte form. It drops the 10-byte form without an answer, and passes the 32-byte and the 38-byte form to the SRT endpoint. sls-srtla answers a KEEPALIVE of 2, 10, 32 or 38 bytes, and drops one of any other length.

irlserver stores the link statistics of the 38-byte KEEPALIVE and uses the round-trip time, the NAK rate and the window in its rating of a link. sls-srtla reads only the round-trip time, and only shows it in its own statistics. The other receivers do not read them.

irlserver and go-irl check about every 3 s and send a KEEPALIVE of their own to each link from which nothing has arrived for about a second, irlserver with 32 bytes and go-irl with 2. OpenIRL sends it only to a link that came back after more than 4 s of silence, and can send two at once. OpenIRL (library) sends it about once a second for 5 s to a link that came back after more than 4 s of silence.

### 3.4. Loss of the SRT endpoint

| Event | Group is removed | Group stays |
| --- | --- | --- |
| A receive fails, for example because the port is closed | BELABOX, irlserver, OpenIRL, go-irl, go-srtla, freewheel, srtla-rs (yannismate) | MediaMTX branch, polyemesis, Moblin, NexusIRL, srt-sender, sls-srtla; CERALIVE (C++) if the port is closed or the error is a temporary one |
| Datagram of fewer than 16 bytes arrives | BELABOX, irlserver, CERALIVE (C++), go-irl, freewheel | OpenIRL, go-srtla, MediaMTX branch, polyemesis, Moblin, NexusIRL, srtla-rs (yannismate), srt-sender, sls-srtla |
| A send fails | BELABOX, go-irl, go-srtla, freewheel; irlserver and OpenIRL unless the error is a temporary one; CERALIVE (C++) unless the port is closed or the error is a temporary one | MediaMTX branch, polyemesis, Moblin, NexusIRL, srtla-rs (yannismate), srt-sender, sls-srtla |
| Nothing arrives from the endpoint for 5 s | srtla-rs (yannismate) | all others, which have no such timer |

Table 9: Events on the socket to the SRT endpoint

srtla-rs (yannismate) treats a KEEPALIVE of 32 or 38 bytes as an SRT datagram and passes it to the endpoint. The first one starts the 5 s of the last row. If nothing comes from the endpoint by then, the group is removed, even if more KEEPALIVE packets arrive. Tests of the running program showed that the group was gone after such KEEPALIVE packets, and that it stayed when the endpoint sent a packet each second.

A receive that fails only for a moment also removes the group in BELABOX, irlserver and freewheel. OpenIRL ignores the error "would block". CERALIVE (C++) ignores that error, a lack of buffer space and an interrupted call. After a failed receive, MediaMTX branch and NexusIRL pass nothing more from the endpoint to the sender in that group.

Programs based on these receivers can differ. srtla-oracle and ctrlirl-obs-srtla-source also remove the group on a temporary error. srtla-windows by default keeps it on a short datagram. The command-line receiver of srt-sender removes the group in the first three rows of the table.

irlserver and CERALIVE (C++) also remove a group when the SRT endpoint rejects the SRT handshake, or sends an SRT SHUTDOWN packet before the first SRT ACK. In CERALIVE (C++), this also applies to a new SRT connection after the endpoint was lost. MediaMTX branch removes the group when its own SRT connection for the group ends.

OpenIRL (library) has the SRT endpoint in the same program, so there is no such socket. The end of the SRT connection does not remove the group. In OpenIRL (library) and openirl-srt, a group stays without links as long as its SRT connection is up, and accepts a new REG2 in that time.

### 3.5. Start

BELABOX, irlserver, OpenIRL, go-irl and go-srtla first send an SRT handshake packet to the endpoint. If no answer comes, they wait and then open their port anyway. With an endpoint that stayed silent, BELABOX, irlserver, OpenIRL and go-srtla opened their port 1.0 to 2.1 s after the start. With no program on the endpoint's port, all five opened their own port within 0.15 s. go-irl contains its SRT endpoint, so the test with a silent endpoint gives no result for it. Section 10.1 names the builds.

srtla-rs (yannismate) exits if no answer comes. freewheel, polyemesis, NexusIRL, srt-sender and sls-srtla open the port at once. OpenIRL (library) has no such check.

### 3.6. Packets to the SRT endpoint

OpenIRL sends two kinds of packets of its own to the SRT endpoint. They never go to an SRTLA2 sender.

- Statistics, type 0x9300: sent at least one second apart, once the SRT socket ID of the endpoint is known. An SRT endpoint that does not know the type needs to ignore it.
- SRT SHUTDOWN, 16 bytes: sent when the group is removed, and when the SRT caller sends a new handshake of the type INDUCTION in the same group. The SRT socket ID of the endpoint has to be known.

```text
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9300         |             Zero              |
 +-------------------------------+-------------------------------+
 |                              Zero                             |
 +---------------------------------------------------------------+
 |                              Zero                             |
 +---------------------------------------------------------------+
 |                   Destination SRT Socket ID                   |
 +---------------+---------------+-------------------------------+
 |  Version = 1  |   Peer Count  |             Zero              |
 +---------------+---------------+-------------------------------+
 |               Total Bitrate without Repeats, kbit/s           |
 +---------------------------------------------------------------+
 |                       Time, ms, high half                     |
 +---------------------------------------------------------------+
 |                       Time, ms, low half                      |
 +---------------------------------------------------------------+
 |                Peer Count entries of 28 bytes                 |
 +---------------------------------------------------------------+
```

Figure 1: Statistics packet

Each entry has seven 32-bit fields: hash of the link address, bitrate without repeats in kbit/s, jitter in microseconds, bytes received (high half, low half), age of the link in seconds, and bitrate in kbit/s. There are at most 16 entries.

## 4. Senders

| Sender | Link is dead after | First packet | KEEPALIVE | All links dead | On REG_ERR |
| --- | --- | --- | --- | --- | --- |
| BELABOX | more than 4 s | REG2 | 2 bytes, idle links | exits after more than 10 s | passes it to the SRT caller, counts as activity |
| irlserver (C++) | more than 4 s | REG2 | 2 bytes, idle links | exits after more than 10 s | passes it to the SRT caller, counts as activity |
| Moblin | more than 5 s | REG2 | 10 bytes, always | keeps trying | writes a log line, counts as activity |
| NexusIRL | more than 5 s | REG2 | 10 bytes, always | keeps trying | counts as activity |
| IRL Stream | more than 5 s | REG2 | 10 bytes, always | keeps trying | writes a log line, counts as activity |
| freewheel | more than 4 s | REG2 | 2 bytes, idle links | stops after more than 10 s | passes it to the SRT caller, counts as activity |
| srt-sender | more than 4 s | REG2 | 2 bytes, always | keeps trying | passes it to the SRT caller, counts as activity |
| irlserver (Rust) | 5 s or more by default | REG2 | 38 bytes, always | keeps trying | ends its wait for REG2 or REG3 and opens the link again with a new socket; if it is not waiting for either, ignores the REG_ERR |
| CERALIVE (Rust) | 5 s or more by default | REG2 | 38 bytes, always | keeps trying | ends its wait for REG2 or REG3; if it is not waiting for either, passes the REG_ERR to the SRT caller, and counts it as activity if the link is registered, or if it was opened less than 5 s ago and has never been registered |
| gst-plugin-srtla | more than 6 s | REG1 | 2 bytes, always | keeps trying | pauses for 5 s, counts as activity |
| fullbars | 3 RTT without proof, within 4 to 8 s (app) or 5 to 10 s (command line) | REG1 | 38 bytes, always | keeps trying | link waits 1 s |
| Bondcast | more than 4 s | REG2 | 10 bytes, idle links | keeps trying | ignores it on a registered link that is alive; otherwise opens a new socket, at most every 2 s, and sends the REG1 or REG2 again |
| Brix | more than 5 s, or more than 3 s and 10000 bytes sent since the last ACK for one of its packets | REG2 | 10 bytes, always | starts the transport again, up to 5 times | link waits 5 s, doubling to 60 s, counts as activity |
| meta-stream | more than 4 s | REG2 | 2 bytes, idle links | keeps trying | writes a log line |
| bloodbond | 5 s or more by default | REG2 | 38 bytes, always | keeps trying | ends its wait for REG2 or REG3 and opens the link again with a new socket; if it is not waiting for either, ignores the REG_ERR |

Table 10: Behavior of senders

"All links dead" applies to a sender that has been connected. Until then, BELABOX, irlserver (C++) and freewheel try the next IPv4 address of the receiver's name, and exit after the last one.

### 4.1. Registration

irlserver (C++) and CERALIVE (C++) fill only the first half of the group ID of their probe with random bytes. irlserver (Rust), CERALIVE (Rust), bloodbond and srtla-output-plugin also send REG1 if no answer to the probe has come after 2 s. Bondcast does so after 0.35 s. After a REG_ERR for a REG1, it sends REG1 again from a new socket.

In many senders, a timer of one second decides when REG1 or REG2 is repeated, and it is already running when the first packet is sent. So the first repeat can come after less than 1 s. The standard names this as a reason not to follow [ERR-03](../#ERR-03) for that repeat.

BELABOX, irlserver (C++), freewheel, Bondcast and meta-stream send SRT datagrams on a link that has recently received something, without checking that it is registered. irlserver (Rust), CERALIVE (Rust) and bloodbond can send on a link before it is registered.

| When | Senders |
| --- | --- |
| At a REG_NGP, once all links of the sender are dead | BELABOX, irlserver (C++), CERALIVE (C++ and Rust), freewheel, fullbars, meta-stream, srt-sender |
| At a REG_NGP, once nothing has come on any registered link for 1.5 s, or for 1 s and two round-trip times if that is longer | irlserver (Rust), bloodbond |
| At a REG_NGP on a registered link, or once all links of the sender are dead | Bondcast |
| At the first REG_NGP | gst-plugin-srtla |
| Only when the transport is started again | Moblin, NexusIRL, IRL Stream, Brix, swae |

Table 11: When a sender sends REG1 again after a lost group

Moblin, NexusIRL, IRL Stream, Brix and swae start the transport again by themselves when the SRT connection is lost.

BELABOX, irlserver (C++ and Rust), CERALIVE (C++ and Rust), bloodbond, srt-sender and gst-plugin-srtla do not check in normal operation where an answer comes from. Moblin, NexusIRL, IRL Stream, freewheel, fullbars, Bondcast, Brix and meta-stream connect the UDP socket, so the system drops packets from other addresses.

BELABOX passes a datagram of 1 to 15 bytes to its SRT endpoint if it is not an SRTLA2 packet that it knows.

irlserver (Rust), CERALIVE (Rust) and bloodbond always pass a REG_NAK to the SRT caller. CERALIVE (Rust) also passes on a REG3 or REG_ERR that it does not expect at that moment. Such a packet counts as activity on a registered link. On a link that has never been registered, it also counts in irlserver (Rust) and bloodbond, and in CERALIVE (Rust) in the first 5 s after the link was opened.

### 4.2. KEEPALIVE

In 60 trials each, BELABOX and freewheel sent the first KEEPALIVE 1.20 to 2.81 s after the last data packet. irlserver (Rust) and CERALIVE (Rust) sent it after 0.98 s or less. Later KEEPALIVE packets followed every 1.0 s.

While CERALIVE (Rust) moves a link to a new socket, it can send a KEEPALIVE of 10 bytes that is padded to 32 bytes and has a random number as its time stamp.

fullbars keeps a link only if something proves that its own packets arrive: REG3, an ACK that lists a packet of the link, or a KEEPALIVE of 10 bytes or more whose time stamp is less than 60 s old. A receiver that answers with fewer than 10 bytes gives no such proof on an idle link. fullbars then declares the link dead after the time in Table 10.

For the round-trip time, Brix uses only its last four time stamps, fullbars only values that are less than 60 s old, Bondcast only values that are at most 4 s old, and irlserver (Rust), CERALIVE (Rust) and bloodbond only values that give 1 to 10000 ms. As proof of delivery, irlserver (Rust), CERALIVE (Rust) and bloodbond also accept 0 ms. Moblin, NexusIRL and IRL Stream use every KEEPALIVE of 10 bytes or more.

### 4.3. Link selection

The method below is used by the BELABOX sender. Moblin, IRL Stream, srt-sender and the classic modes of irlserver (Rust) and bloodbond are built on it too.

Each link has a window in thousandths of a packet. The window starts at 20000, and stays between 1000 and 60000. A link also counts its packets in flight: sent, but not yet acknowledged.

```text
score = window / (in_flight + 1)        integer division
```

Figure 2: Score of a link

The sender puts the next packet on the link with the highest score.

| Event | Change |
| --- | --- |
| SRT data sent on the link | in_flight + 1 |
| SRTLA ACK for a packet of this link | in_flight - 1, then window + 29 if in_flight * 1000 is larger than the window |
| SRTLA ACK for any packet | window + 1 on every link that has received something |
| SRT ACK | older packets leave in_flight, window unchanged |
| SRT NAK for a packet of this link | window - 100, in_flight unchanged |

Table 12: Changes of the window and of the packets in flight

Known differences:

- In srt-sender the window of a link starts at 1000.
- Moblin, IRL Stream and the classic modes of irlserver (Rust) and bloodbond multiply the score by a weight the user sets. The weight fades out as the window shrinks from 20000 to 10000.
- The enhanced mode of irlserver (Rust) and bloodbond adds quality, round-trip time and a limit for the packets in flight to the score. In its normal selection it changes the link only when the new score is at least 1.10 times the old one. Keyframes, retransmitted packets and the case that all links are weak follow other criteria.
- gst-plugin-srtla, and sanlega in its mode rtt-threshold, do not send on a link whose window is full.

### 4.4. Counting of ACK entries

When one entry of an SRTLA ACK arrives on a link, the senders lower the packets in flight as follows:

| Link whose count goes down | Senders |
| --- | --- |
| The first link, in the order of its list, that still remembers the packet | BELABOX, irlserver (C++), freewheel, Bondcast, meta-stream, srt-sender |
| Every link that still remembers the packet | Moblin, NexusIRL, IRL Stream, Brix |
| The link of the ACK if it remembers the packet, otherwise the first other one that does | irlserver (Rust), CERALIVE (Rust), bloodbond, fullbars |
| The link that sent the packet last | gst-plugin-srtla |

Table 13: Link on which one ACK entry lowers the packets in flight

A sender remembers its last 255 packets per link (BELABOX, irlserver (C++), freewheel, Bondcast), 256 (meta-stream, srt-sender) or 2048 (fullbars). gst-plugin-srtla remembers 32768 packets in total, each for 2 s. Moblin, NexusIRL, IRL Stream, Brix, irlserver (Rust), CERALIVE (Rust) and bloodbond have no limit.

| After an SRT NAK for a packet | Senders |
| --- | --- |
| The link forgets it and in_flight stays, so a later ACK entry does not lower it | BELABOX, irlserver (C++), freewheel, Bondcast, meta-stream, srt-sender |
| The link forgets it and in_flight goes down by one | Moblin, NexusIRL, IRL Stream, Brix, irlserver (Rust), CERALIVE (Rust), bloodbond |
| It stays, and a later ACK entry lowers in_flight | gst-plugin-srtla, fullbars |

Table 14: Packets in flight after an SRT NAK

In the mode "Experimental" of Moblin, which is off by default, the link forgets the packet, but in_flight goes down only at the next SRT ACK.

In most senders nothing happens if an ACK entry does not come. gst-plugin-srtla drops a packet from those in flight after 2 s. For Brix and fullbars, a missing ACK entry is a sign that the link is bad. irlserver (Rust), CERALIVE (Rust), bloodbond and Bondcast can hold back a link without ACK entries while another one works.

### 4.5. Copies of data packets

| Program | When it sent copies |
| --- | --- |
| irlserver (Rust) | 1 of 100 data packets, to each link that was held back because it was stalled or of bad quality |
| CERALIVE (Rust) | the same |
| openstreambox (Rust, branch) | the same |
| openstreambox (Rust, v4.2.0-osb2) | the same |
| bloodbond | the same |

Table 15: When senders sent copies

Bondcast tests a link that it holds in reserve with copies of data packets: first 3, and 12 more if the first ones arrive without much delay. It marks the copies as retransmitted.

## 5. Addresses and sizes

| Program | Sender | Receiver |
| --- | --- | --- |
| BELABOX | IPv4 | IPv4 |
| irlserver (C++) | IPv4 | IPv4 and IPv6 |
| OpenIRL |  | IPv4 |
| OpenIRL (library) |  | as configured |
| openirl-srt |  | as configured |
| go-irl |  | IPv4 and IPv6 |
| go-srtla |  | IPv4 and IPv6 |
| MediaMTX branch |  | IPv4 and IPv6 |
| Moblin | IPv4 and IPv6 | IPv4 |
| NexusIRL | IPv4 and IPv6 | IPv4 and IPv6 |
| IRL Stream | IPv4 and IPv6 |  |
| polyemesis |  | as configured |
| srtla-rs (yannismate) |  | IPv4 |
| sls-srtla |  | as configured |
| freewheel | IPv4 | IPv4 |
| srt-sender | IPv4 | IPv4 |
| irlserver (Rust) | IPv4 and IPv6 |  |
| CERALIVE (Rust) | IPv4 and IPv6 |  |
| gst-plugin-srtla | IPv4 and IPv6 |  |
| fullbars | IPv4 and IPv6 |  |
| Bondcast | IPv4 and IPv6 |  |
| Brix | IPv4 and IPv6 |  |
| meta-stream | IPv4 and IPv6 |  |
| bloodbond | IPv4 and IPv6 |  |

Table 16: Address families

If a cell is empty, the program does not have this role.

"As configured" means that whether IPv4 or IPv6 is used depends on the listen address. OpenIRL Relay listens on IPv4 only. In the tests, irlserver, go-irl, go-srtla and NexusIRL accepted a link over IPv6 in a group that was created over IPv4. On each network, the Android versions of Bondcast and meta-stream use the one address that the system returns for the name of the receiver. fullbars prefers IPv4 in its Android app, and Bondcast in its iOS app. IRL Stream also prefers IPv4.

The default port for SRTLA2 is 5000 in irlserver, OpenIRL, OpenIRL Relay, go-irl, go-srtla, Moblin, NexusIRL, srt-sender, sls-srtla and ctrlirl-obs-srtla-source, and 8891 in MediaMTX branch. BELABOX, freewheel, srtla-rs (yannismate) and OpenIRL (library) have no default. In polyemesis SRTLA2 is off by default, and its documentation uses 5000. Only srt-sender can use one UDP port for SRT and SRTLA2 together, and does so by default.

Many programs have a buffer of 1500 bytes and cut off the rest of a longer datagram. OpenIRL (library) and openirl-srt have one of 1488 bytes for IPv4 and 1468 bytes for IPv6, and drop a longer datagram. MediaMTX branch, srt-sender, IRL Stream and the NexusIRL receiver have one of 2048 bytes, and sls-srtla has one of 65536 bytes. polyemesis drops a datagram of more than 1500 bytes. swae always pads short media packets. Moblin does so if the user turns it on.

## 6. SRT libraries

SRTLA2 only forwards SRT packets. The SRT library behind the receiver decides what happens when they arrive in another order, see [Section 6.2](../#order) of the standard.

Some SRT libraries have changes for SRTLA2. Table 18 compares them with the library from Haivision in the first row.

| Library | SRT version | Commit | Date |
| --- | --- | --- | --- |
| Haivision | 1.5.7 | [899348d831](https://github.com/Haivision/srt/tree/899348d8318eb9a3c5a5b6ec43c4a1114288773a) | 2026-08-28 |
| BELABOX | 1.4.2 | [4b6e11be7d](https://github.com/BELABOX/srt/tree/4b6e11be7d2090a3c982c71903b56ed748075e9a) | 2026-07-22 |
| irlserver | 1.5.6 | [164d51bb24](https://github.com/irlserver/srt/tree/164d51bb24e258285d1a99c881b55af7e9a94894) | 2026-07-21 |
| OpenIRL | 1.5.7 | [9be77b5f2e](https://github.com/OpenIRL/srt/tree/9be77b5f2e074e7c05f9a068e4068ea8e22913b3) | 2026-12-05 |
| openirl-srt | 1.5.7 | [f117b01ce8](https://github.com/AlexanderWagnerDev/openirl-srt/tree/f117b01ce87118c3b17028f1df62254962fd8818) | 2026-11-09 |
| CERALIVE | 1.5.7 | [6983807bb8](https://github.com/CERALIVE/srt/tree/6983807bb807fa3be3e77d0c99307a1bc129cd90) | 2026-10-06 |
| eerimoq | 1.5.7 | [f5f4475663](https://github.com/eerimoq/srt/tree/f5f4475663efc9f31f9deea68ac3fc3e653e04da) | 2026-09-09 |
| gosrt 0.13.0 | written in Go | [1ac99245e6](https://github.com/datarhei/gosrt/tree/1ac99245e6e8b02fc1e98501648297cf96d4e4d9) | 2026-10-23 |
| gosrt 0.14.0 | written in Go | [e88101f1e9](https://github.com/datarhei/gosrt/tree/e88101f1e96ebd0f779ea2c3e6a05f111b69097d) | 2026-12-15 |
| gosrt 0.15.0 | written in Go | [1a2fda9560](https://github.com/datarhei/gosrt/tree/1a2fda9560e7f4c097ce6e68b44f8c73ae7cda3f) | 2026-12-24 |
| fullbars, a changed gosrt 0.13.0 | written in Go | [07d053bc68](https://github.com/AnnabelleChimpton/fullbars/tree/07d053bc687094577dcd59ff61af4e1de69ea07d) | 2026-12-20 |

Table 17: SRT libraries

| Library | Turned on by | Wait before the first NAK | Repeated NAK |
| --- | --- | --- | --- |
| Haivision | no such setting | up to SRTO_LOSSMAXTTL packets, gets shorter and longer | all missing packets |
| BELABOX | always on | SRTO_LOSSMAXTTL packets | none |
| irlserver | SRTO_SRTLAPATCHES | SRTO_LOSSMAXTTL packets | packets whose wait is over |
| OpenIRL | SRTO_SRTLA | one more packet, and 100 to 500 ms | packets whose wait is over, as long as they can still come in time |
| openirl-srt | SRTO_SRTLA | one more packet, and 100 to 500 ms | packets whose wait is over, as long as they can still come in time |
| CERALIVE | SRTO_REORDERFREEZE for the wait, SRTO_PERIODICNAKGATE for the repeats | SRTO_LOSSMAXTTL packets | gate 0: all missing packets. Gate 1: packets whose wait is over. Gate 2: none |
| eerimoq | SRTO_SRTLAPATCHES | SRTO_LOSSMAXTTL packets | none |
| gosrt 0.13.0 | no such setting | none | all missing packets |
| gosrt 0.14.0 | no such setting | up to LossMaxTTL packets, gets shorter and longer | all missing packets |
| gosrt 0.15.0 | no such setting | up to LossMaxTTL packets, gets shorter and longer | all missing packets |
| fullbars, a changed gosrt 0.13.0 | LossMaxTTL | LossMaxTTL packets (64 in the fullbars server), more at a high bitrate, but at most 1/8 of the SRT latency (20 to 250 ms) | packets whose wait is over |

Table 18: Missing packets in SRT libraries

- Wait: how many later packets may arrive before the library reports a missing one. SRTO_LOSSMAXTTL is an option of the library. It is 0 by default, and then there is no wait.
- Repeated NAK: which of the missing packets the library reports again from time to time.

Table 18 describes an SRT listener whose peer marks the packets that it sends again. While the setting in the second column is off, irlserver, OpenIRL, openirl-srt, CERALIVE and eerimoq work like Haivision. In the Haivision library, the wait gets shorter when packets come in order, and longer again when one comes late.

In CERALIVE the option SRTO_SRTLAPATCHES turns on SRTO_REORDERFREEZE and sets the gate to 2. The option with this name has the number 118 there, and 120 in irlserver and eerimoq. In OpenIRL the number 120 is SRTO_SRTLA. openirl-srt has both names for the number 120.

With SRTO_SRTLA on, OpenIRL (library) and openirl-srt do not use SRTO_LOSSMAXTTL for the wait. They wait for one more packet, and for a time based on the delay differences between the links: 100 to 500 ms, and 250 ms before they have measured them. SRTO_NAKREPORT does not turn their repeated NAK off. Both raise a receiver latency of less than 1000 ms to 1000 ms, and the sender gets the raised value in the SRT handshake.

gosrt 0.13.0 reads the option lossmaxttl but does not use it. gosrt 0.14.0 and 0.15.0 use it as the limit of the wait. It is 0 by default, and then there is no wait. All three repeat a NAK after half of the round-trip time plus twice its variation, and not before 20 ms.

The programs in Table 19 contain SRT code or come with an SRT library. If the last column is empty, the program changes none of the settings above.

| Program | Role | SRT code | Settings |
| --- | --- | --- | --- |
| Moblin | sender | its own Swift code (default), or eerimoq ("Official") |  |
| Moblin | receiver | eerimoq, as a binary file | SRTO_SRTLAPATCHES, SRTO_LOSSMAXTTL 30 |
| openstreambox (Moblin) | both | like Moblin | like Moblin |
| NexusIRL | sender | its own Kotlin code, after Moblin |  |
| IRL Stream | sender | RootEncoder 2.8.2 |  |
| Brix | sender | its own Kotlin code |  |
| swae | sender | SRT 1.5.3 as a binary file (default), or its own Swift code ("New SRT") |  |
| swae | receiver | SRT 1.5.3 as a binary file | SRTO_SRTLAPATCHES, SRTO_LOSSMAXTTL 30 |
| fullbars | sender | RootEncoder 2.8.2 |  |
| srt-sender | sender | RootEncoder 2.8.2 |  |
| meta-stream | sender | RootEncoder 2.8.1 (Android), HaishinKit 2.3.0 or later (iOS) |  |
| Bondcast | sender | SrtDroid 1.10.1 (Android), HaishinKit 2.3.3 or a later 2.3 version (iOS) |  |
| gst-plugin-srtla | sender | the SRT library of the installed GStreamer |  |
| srtla-output-plugin | sender | irlserver, SRT 1.5.6, with its own way to send packets | SRTO_SRTLAPATCHES not set |
| eirl-encoder | sender | Haivision |  |
| LifeStreamer | sender | a StreamPack fork with SrtDroid 1.10.1: [StreamPack @ 4ff700f55a](https://github.com/dimadesu/LifeStreamer/tree/edb7bb4713cdf959e062129e7107a29c2544508b) |  |
| OpenIRL (library) | receiver | OpenIRL, the same library | SRTO_SRTLA |
| OpenIRL Relay | receiver | OpenIRL 1.5.7, as a Git submodule: [srt @ 9be77b5f2e](https://github.com/OpenIRL/openirl-relay/tree/69a8a6119f40c8065b099377fab739e1c916816b) | SRTO_SRTLA |
| openirl-srt | receiver | openirl-srt, the same library | SRTO_SRTLA |
| sls-srtla | receiver | Haivision 1.5.7 | SRTO_LOSSMAXTTL 1000 by default, then changed about once a second to the number of packets in 300 ms, from 1 to 1000 |
| go-irl | receiver | gosrt 0.15.0 |  |
| MediaMTX branch | receiver | gosrt 0.14.0 |  |
| polyemesis | receiver | gosrt 0.13.0 |  |
| ctrlirl-obs-srtla-source | receiver | Haivision (Linux, macOS), the SRT library of OBS (Windows) | SRTO_LOSSMAXTTL 40 |

Table 19: SRT code in programs

Moblin gets the binary file from the Swift package SrtSwift, at commit 8e1e72bf43. It is not known which commit of the library the binary files of Moblin and swae were built from.

BELABOX, irlserver (C++ and Rust), CERALIVE (C++ and Rust), OpenIRL, go-srtla, srtla-rs (yannismate), freewheel, srtla-oracle, avixes, bloodbond and the receivers of NexusIRL and srt-sender have no SRT code. They pass the packets to another program.

Some projects recommend which SRT library to use behind the receiver:

- BELABOX: its README describes the BELABOX library with SRTO_LOSSMAXTTL 40.
- CERALIVE (C++): its tests use the tag srt-v1.5.7+ceralive.2.
- freewheel: its test scripts use `srt-live-transmit` from Debian with SRTO_LOSSMAXTTL 40.
- fullbars: its server uses the receiver of BELABOX and the changed gosrt from Table 17.
- Bondcast: its server files use the receiver of irlserver (C++), and SRS v6.0-r3 with the irlserver library and the changes of Haivision 1.5.7. They turn on SRTO_SRTLAPATCHES, and set SRTO_LOSSMAXTTL to the number of packets in 250 ms, but at least 10 and at most 200.

## 7. Common divergences

Section 2 shows every result of the automated tests. This section describes some of the differences that the tests found between the programs and the rules. Each one is listed with the programs that showed it, out of the programs tested in that role.

- Sending REG1 on a link before REG_NGP has come back there (rule [REG-19](../#REG-19)): 5 of the 9 senders tested. gst-plugin-srtla starts with REG1. irlserver (Rust), CERALIVE (Rust) and openstreambox (Rust, v4.2.0-osb2) send REG1 when their probes have had no answer for about 2 s. freewheel also sends REG1 on its other link, whose probe got no answer. BELABOX, Moblin, srtla-windows and Bond Bunny send REG1 only after REG_NGP has come back on that link.
- Removing a pending group in less than 10 s (rule [TMO-06](../#TMO-06)): 4 of the 13 receivers tested. They are the receiver that the tested builds of irlserver (C++) and CERALIVE (C++) share, go-srtla, OpenIRL, and OpenIRL (library) in OpenIRL Relay. Each accepted a REG1 and then got no packet for 9.65 s. After that, each answered a REG2 for that group with REG_NGP.
- Padding the answer to a KEEPALIVE of 10 or 11 bytes with zero bytes to 32 bytes (rule [SEC-07](../#SEC-07)): 3 of the 13 receivers tested. They are the receiver that the tested builds of irlserver (C++) and CERALIVE (C++) share, OpenIRL, and OpenIRL (library) in OpenIRL Relay. Within 1 ms, each sends back the bytes of the KEEPALIVE, followed by zero bytes up to 32. OpenIRL and OpenIRL (library) do the same with KEEPALIVEs of 2 and 3 bytes. The receiver that the tested builds of irlserver (C++) and CERALIVE (C++) share also sends a KEEPALIVE of its own about every 3 s. Since KEEPALIVEs of 2 and 3 bytes have no time stamp, the tests could not match its answers to them, and did not judge those answers. A sender that follows rule [FMT-03](../#FMT-03) treats a padded answer to the 10-byte KEEPALIVE like one without padding.
- Answering a KEEPALIVE with a new 2-byte packet instead of its bytes (rule [KA-03](../#KA-03)): 1 of the 13 receivers tested, MediaMTX branch. The tests ran an older commit of it. At the commit in Section 1, it returns the bytes of the KEEPALIVE.

## 8. Differences from the rules

Each entry names a rule of the standard and the programs that differ from it. Each entry is based on the source code at the commit in Section 1, and its links go to those lines. Words such as never and any in an entry describe that source.

Some entries end with a test result. It means that the tests recorded a failure for that program, role and rule (see Section 2). For a SHOULD or SHOULD NOT rule, the result is "not followed", and for other rules it is "fail". If a result names programs, it applies only to those programs. If it names none, it applies to every program in the entry.

### ACK-02

[ACK-02](../#ACK-02): A receiver MUST send an ACK on a link when it has counted 10 packets there since its last ACK, without waiting for another packet.

- srtla-rs (yannismate): the first two bytes of the ACK are 00 00 and the type is at byte 2, so no packet with type 0x9100 is sent. Source: [packets.rs:102](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L102), [receiver.rs:271](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L271). Test result: fail
- sls-srtla: by default, holds back ACK packets on a link that has more reordered or repeated packets than the other links of its group. It then sends an ACK only after every 20, 30 or 40 packets there. Source: [receiver.rs:78](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L78), [547](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L547), [559](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L559), [1315](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1315), [1633](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1633)

### ACK-04

[ACK-04](../#ACK-04): A sender SHOULD NOT react to a missing ACK for up to 9 packets as it does to an SRT NAK, or declare the link dead for it, because the receiver may be waiting for a full batch.

- Brix: registers a link again when more than 3 s and more than 10000 bytes sent have passed since the last ACK for one of its packets. Eight packets of 1332 bytes are enough. Source: [SrtlaConnection.kt:696](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L696), [708](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L708), [1111](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L1111), [1115](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L1115)

### ACK-05

[ACK-05](../#ACK-05): An ACK MUST hold one sequence number for each packet counted on its link since the last ACK on that link, with repeats.

- sls-srtla: an ACK holds only the last 10 packets, so after ACK packets that were held back, the earlier packets are missing. Source: [receiver.rs:121](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L121), [1314-1315](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1314-L1315), [1322](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1322)

### ACK-07

[ACK-07](../#ACK-07): An ACK SHOULD list its sequence numbers in order of arrival.

- srtla-rs (yannismate): each datagram is handled in its own task, so the order of the entries can differ from the order of arrival. Source: [srtla_rec.rs:9](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/bin/srtla_rec.rs#L9), [receiver.rs:19](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L19), [133](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L133), [270](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L270)

### DATA-01

[DATA-01](../#DATA-01): A sender SHOULD send SRT datagrams only on registered links.

- BELABOX, irlserver (C++): sends on a link that received a datagram other than REG2 and REG_NGP in the last 4 s, without a check for REG3. Source: BELABOX [srtla_send.c:202](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L202), [381](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L381); irlserver (C++) [sender.cpp:194](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L194), [378](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L378)
- freewheel: sends on a link that received a datagram other than REG2 and REG_NGP in the last 4 to 5 s, without a check for REG3. The range is there because freewheel counts time in whole seconds. Source: [link_activity.rs:24](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/link_activity.rs#L24), [sender.rs:189](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L189), [296](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L296)
- irlserver (Rust), openstreambox (Rust, v4.2.0-osb2), bloodbond: before the first REG3, sends on links that were opened, or received something, less than 5 s ago. Source: irlserver (Rust) [connection/mod.rs:1293](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/crates/srtla-core/src/connection/mod.rs#L1293), [packet_handler.rs:377](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/src/sender/packet_handler.rs#L377), [537](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/src/sender/packet_handler.rs#L537); openstreambox (Rust, v4.2.0-osb2) [connection/mod.rs:25](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/connection/mod.rs#L25), [1342](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/connection/mod.rs#L1342), [1350](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/connection/mod.rs#L1350), [sender/mod.rs:480](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/mod.rs#L480), [packet_handler.rs:296](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/packet_handler.rs#L296), [332](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/packet_handler.rs#L332); bloodbond [link_life.blood:195](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/link_life.blood#L195), [197](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/link_life.blood#L197), [reconnection.blood:16](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/reconnection.blood#L16), [routing.blood:12](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/routing.blood#L12), [packets.blood:32-33](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/srtla-send/packets.blood#L32-L33). Test result for irlserver (Rust), openstreambox (Rust, v4.2.0-osb2): not followed
- CERALIVE (Rust): before the first REG3, sends on a link in the first 5 s after it was opened, and up to 5 s after the last packet that arrived in that time. Source: [connection/mod.rs:26](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/connection/mod.rs#L26), [1228](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/connection/mod.rs#L1228), [1235](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/connection/mod.rs#L1235), [sender/mod.rs:672](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/mod.rs#L672), [packet_handler.rs:401](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/packet_handler.rs#L401), [419](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/packet_handler.rs#L419), [551](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/packet_handler.rs#L551). Test result: not followed
- Bondcast: sends on a link that received a datagram other than REG2, REG_NGP, REG_ERR and REG_NAK in the last 4 s, without a check for REG3. On the link that brought the REG2 of a new group, it sends without waiting for REG3. Source: [SrtlaScheduler.kt:102-104](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SrtlaScheduler.kt#L102-L104), [114](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SrtlaScheduler.kt#L114), [203](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SrtlaScheduler.kt#L203), [GroupRegistration.kt:87](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L87)
- meta-stream: sends on a link that received a datagram other than REG2, REG_NGP, REG_ERR and REG_NAK in the last 4 s, without a check for REG3. Source: [Srtla.swift:224](https://github.com/saeedkolivand/meta-stream/blob/89cfc72cedf006c4f6749b59df2024995a685f30/Packages/MetaStreamKit/Sources/Engine/Uplink/Srtla.swift#L224), [Srtla.kt:210](https://github.com/saeedkolivand/meta-stream/blob/89cfc72cedf006c4f6749b59df2024995a685f30/android/feature/engine/src/main/kotlin/com/saeedkolivand/metastream/streaming/uplink/Srtla.kt#L210), [266](https://github.com/saeedkolivand/meta-stream/blob/89cfc72cedf006c4f6749b59df2024995a685f30/android/feature/engine/src/main/kotlin/com/saeedkolivand/metastream/streaming/uplink/Srtla.kt#L266)

### DATA-02

[DATA-02](../#DATA-02): A receiver MUST forward each SRT datagram from a registered link to the SRT endpoint without changing its bytes, except that it can drop a repeated SRT NAK packet.

- irlserver: two different SRT NAK packets count as the same if a hash of the first bytes after the SRT header, at most 128, is the same, so the second one can be dropped. Source: [srtla_handler.cpp:44](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/protocol/srtla_handler.cpp#L44), [157](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/protocol/srtla_handler.cpp#L157), [nak_dedup.h:23-24](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/utils/nak_dedup.h#L23-L24)
- Moblin, NexusIRL: collects SRT data packets and passes them on when a data packet arrives more than 25 ms after it last passed packets on. Nothing else starts this, so the last packets can stay in the program. Source: Moblin [SrtlaServerClient.swift:69](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L69), [77](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L77), [218](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L218), [220](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L220); NexusIRL [SrtlaServer.kt:258](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L258), [267](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L267), [329](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L329), [331](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L331)
- sls-srtla: adds four zero bytes to an SRT KEEPALIVE, SHUTDOWN or ACKACK packet of 16 bytes. Source: [packet.rs:507](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L507), [511](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L511), [541](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L541), [receiver.rs:1335](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1335)

### DATA-04

[DATA-04](../#DATA-04): A sender MUST forward SRT datagrams from the receiver to its SRT endpoint without changing their bytes, except that it can drop a repeated copy of an SRT control packet.

- Moblin: in the mode "Experimental", which is off by default, drops an SRT ACK packet that is not newer than the last one. Source: [LocalListener.swift:35](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/LocalListener.swift#L35), [RemoteConnection.swift:516](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L516), [520](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L520), [SrtAckDeduplicator.swift:7](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtAckDeduplicator.swift#L7), [SrtlaClient.swift:487](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L487)
- fullbars: while the SRT caller is in its handshake, drops SRT control packets from the receiver except handshake and shutdown. Source: [SrtlaCore.kt:294](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L294), [868-869](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L868-L869), [874](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L874)
- Bondcast: once the SRT caller has sent the second packet of its handshake, drops late answers to the first one. Source: [SessionSetup.kt:26](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SessionSetup.kt#L26), [47](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SessionSetup.kt#L47), [SrtlaScheduler.kt:161](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SrtlaScheduler.kt#L161)

### DATA-06

[DATA-06](../#DATA-06): A receiver SHOULD NOT change the bytes of an SRT datagram from the SRT endpoint.

- irlserver: if a datagram of fewer than 32 bytes goes to a single link, pads it with zero bytes to 32 bytes. Source: [pad_sendto.h:8](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/protocol/pad_sendto.h#L8), [10-11](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/protocol/pad_sendto.h#L10-L11), [srt_handler.cpp:159](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/protocol/srt_handler.cpp#L159)

### DATA-07

[DATA-07](../#DATA-07): A sender SHOULD NOT pass a REG2, REG3, REG_ERR or REG_NGP to its SRT endpoint either.

- BELABOX, irlserver (C++), freewheel, srt-sender: passes REG_ERR to the SRT caller. Source: BELABOX [srtla_send.c:423](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L423), [430](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L430); irlserver (C++) [sender.cpp:420](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L420), [428](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L428); freewheel [sender.rs:217](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L217); srt-sender [Srtla.kt:172](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/app/src/main/java/kr/chmbc/srtcast/Srtla.kt#L172). Test result for BELABOX, freewheel: not followed
- CERALIVE (Rust), openstreambox (Rust, v4.2.0-osb2): passes a REG3 or REG_ERR that it does not expect at that moment to the SRT caller. Source: CERALIVE (Rust) [registration/mod.rs:267](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L267), [269](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L269), [271](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L271), [uplink_recv.rs:68](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/uplink_recv.rs#L68), [161](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/uplink_recv.rs#L161); openstreambox (Rust, v4.2.0-osb2) [registration/mod.rs:223](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L223), [228](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L228), [packet_handler.rs:138](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/packet_handler.rs#L138), [uplink_recv.rs:45](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/uplink_recv.rs#L45), [158](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/uplink_recv.rs#L158). Test result: not followed
- gst-plugin-srtla: passes a REG2 of fewer than 258 bytes to the SRT caller. Source: [srtla.rs:442](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L442), [476](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L476), [517](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L517)

### ERR-01

[ERR-01](../#ERR-01): A receiver MUST NOT answer a datagram from an unknown address unless it is a REG1 or REG2 of 258 bytes.

- srt-sender: in its default mode, takes plain SRT on the same port. It opens a relay for an SRT handshake packet from an unknown address, and passes the answers of the SRT endpoint back to that address. Source: [SRT수신기.pyw:138](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L138), [140-141](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L140-L141), [185](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L185), [460](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L460), [603](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L603)

### ERR-02

[ERR-02](../#ERR-02): A receiver SHOULD drop a datagram that is shorter than 16 bytes and is not an SRTLA2 packet, because the SRT header alone has 16 bytes and a shorter datagram cannot be an SRT packet.

- Moblin, NexusIRL: on a registered link, passes SRT data datagrams of 4 to 15 bytes and SRT control datagrams of 2 to 15 bytes to the SRT endpoint. Source: Moblin [SrtlaServerClientConnection.swift:77](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L77), [110](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L110), [125](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L125), [131](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L131); NexusIRL [SrtlaServer.kt:387](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L387), [395](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L395), [404](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L404), [411](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L411). Test result: not followed

### ERR-03

[ERR-03](../#ERR-03): A sender that repeats REG1 or REG2 on a link SHOULD do so at most once per second.

- CERALIVE (Rust), openstreambox (Rust, v4.2.0-osb2), srtla-output-plugin, openstreambox (Rust, branch): when a link times out in the same pass in which a new group is announced on all links, sends the same REG2 twice at once on it. Source: CERALIVE (Rust) [registration/mod.rs:389](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L389), [391](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L391), [housekeeping.rs:84](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/housekeeping.rs#L84), [119](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/housekeeping.rs#L119), [158](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/housekeeping.rs#L158), [269](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/housekeeping.rs#L269), [sender/mod.rs:91](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/mod.rs#L91); openstreambox (Rust, v4.2.0-osb2) [registration/mod.rs:328](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L328), [330](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L330), [housekeeping.rs:123](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/housekeeping.rs#L123), [181](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/housekeeping.rs#L181), [247](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/housekeeping.rs#L247); srtla-output-plugin [registration/mod.rs:271-272](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/crates/srtla-core/src/registration/mod.rs#L271-L272), [327](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/crates/srtla-core/src/registration/mod.rs#L327), [329](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/crates/srtla-core/src/registration/mod.rs#L329), [housekeeping.rs:87](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/src/sender/housekeeping.rs#L87), [106-108](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/src/sender/housekeeping.rs#L106-L108), [162](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/src/sender/housekeeping.rs#L162), [172-175](https://github.com/matiaspl/srtla-output-plugin/blob/a2a5984d81e6757b6757a3e77e207874c75ace08/third_party/srtla_send/src/sender/housekeeping.rs#L172-L175); openstreambox (Rust, branch) [registration/mod.rs:328](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/crates/srtla-core/src/registration/mod.rs#L328), [330](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/crates/srtla-core/src/registration/mod.rs#L330), [housekeeping.rs:123](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L123), [127](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L127), [162](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L162), [181](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L181), [237](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L237), [247](https://github.com/openstreambox/srtla-send-rs/blob/9ea1ee54ef21f377246c442b85ca2cd2cb08be71/src/sender/housekeeping.rs#L247)
- fullbars: repeats REG2 every 500 ms. Source: [SrtlaCore.kt:33](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L33), [445](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L445), [447](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L447), [SrtlaSender.kt:38](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaSender.kt#L38)
- Bondcast: sends REG1 or REG2 again at once from a new socket after a REG_ERR, and REG2 again at once on its live links when the SRT connection is rejected, or closed before the first SRT ACK. Source: [GroupRegistration.kt:110-111](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L110-L111), [119](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L119), [SrtlaScheduler.kt:163](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SrtlaScheduler.kt#L163), [SessionSetup.kt:57](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SessionSetup.kt#L57), [59](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/SessionSetup.kt#L59)

### EXT-03

[EXT-03](../#EXT-03): A sender SHOULD NOT compute a round-trip time from a KEEPALIVE whose bytes 2 to 9 are all zero or are later than its own clock.

- Moblin, NexusIRL, IRL Stream: uses all zero bytes as a time, and treats a later time as 0 ms. Source: Moblin [RemoteConnection.swift:392](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L392), [410-411](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L410-L411), [415](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L415); NexusIRL [RemoteConnection.kt:307](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L307), [318-319](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L318-L319), [326](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L326); IRL Stream [RemoteConnection.kt:279-280](https://github.com/Roamery/irlstream/blob/3e0f57119166c3d84e336b7b1d3390eb449681dd/app/src/main/java/com/irlstream/app/srtla/RemoteConnection.kt#L279-L280)
- fullbars: uses a time of 0 in the first 60 s after its start. Source: [SrtlaCore.kt:396-397](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L396-L397), [SrtlaSender.kt:39](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaSender.kt#L39), [Protocol.kt:243](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/protocol/Protocol.kt#L243)
- Brix: uses a time of 0, or one later than its clock after a new registration, if it is among the last four that it sent. Source: [SrtlaConnection.kt:676](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L676), [987](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L987), [995](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L995), [1035](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L1035)

### EXT-04

[EXT-04](../#EXT-04): A program MUST NOT send an SRTLA2 peer a packet of its own with a type from 0x9000 to 0x9FFF that this document does not list, unless the peer has shown that it understands the type.

- srt-sender: about once a second, sends a packet of type 0x9F10 on each link that is not dead. It holds the kind of network, the signal strength and the round-trip time. The sender does not check whether the receiver knows the type. Source: [Srtla.kt:230](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/app/src/main/java/kr/chmbc/srtcast/Srtla.kt#L230), [238](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/app/src/main/java/kr/chmbc/srtcast/Srtla.kt#L238)

### FMT-03

[FMT-03](../#FMT-03): A sender MUST treat a REG3, REG_ERR or REG_NGP, or a KEEPALIVE of 2 or 10 bytes, that is padded with zero bytes to 32 bytes the same as the packet without padding, in everything that concerns registration and whether a link is alive.

- fullbars: in the first 60 s after its start, accepts a KEEPALIVE of 2 bytes that is padded to 32 bytes as proof that the link works, but not one without padding. Source: [SrtlaCore.kt:395](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L395), [399](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L399), [434](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L434), [SrtlaSender.kt:39](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaSender.kt#L39)

### FMT-08

[FMT-08](../#FMT-08): A receiver SHOULD NOT send REG3 on a registered link for a REG2 with a UDP payload length other than 258 bytes.

- Moblin, NexusIRL: on a registered link, answers a REG2 of any length from 2 bytes with REG3. Source: Moblin [SrtlaServerClientConnection.swift:102-103](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L102-L103), [117](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L117), [120](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L120); NexusIRL [SrtlaServer.kt:153-154](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L153-L154), [182](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L182), [409](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L409). Test result: not followed

### KA-01

[KA-01](../#KA-01): A sender MUST NOT let 4 seconds pass on a registered link without sending an SRT datagram or a KEEPALIVE there.

- gst-plugin-srtla: after REG_ERR on any link, its timer sends nothing on all links for 5 s. Source: [srtla.rs:38](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L38), [41](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L41), [539](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L539), [614](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L614)

### KA-02

[KA-02](../#KA-02): A receiver MUST answer each KEEPALIVE that arrives on a registered link, on that link.

- srtla-rs (yannismate): answers only a KEEPALIVE of 2 bytes. It drops one of 10 bytes and passes those of 32 and 38 bytes to the SRT endpoint. Source: [packets.rs:7](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L7), [60](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L60), [66](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L66). Test result: fail
- sls-srtla: drops a KEEPALIVE with another length than 2, 10, 32 or 38 bytes. Source: [packet.rs:285](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L285), [288](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L288), [receiver.rs:1058](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1058)

### KA-06

[KA-06](../#KA-06): A sender SHOULD treat a KEEPALIVE that the receiver sends on a registered link as a sign that the link works.

- fullbars: accepts an answer as proof that the link works only if its time stamp is less than 60 s old. A 2-byte answer does not count. Source: [SrtlaCore.kt:395](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L395), [399](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L399), [434](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L434)

### REG-02

[REG-02](../#REG-02): A sender MUST ignore a REG2 from the receiver unless bytes 2 to 129 are a Sender ID that it sent for its current attempt to create a group, including probes sent before REG1 as part of that attempt.

- openstreambox (Rust, v4.2.0-osb2): does not compare the Sender ID. While it waits for a REG2 on the link of its REG1, it accepts a REG2 with any Sender ID there. Source: [registration/mod.rs:318](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L318), [321](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L321), [323](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/registration/mod.rs#L323). Test result: fail

### REG-04

[REG-04](../#REG-04): A sender SHOULD fill the Sender ID from a cryptographic random source.

- NexusIRL, Bondcast: uses a random source that is not cryptographic. Source: NexusIRL [RemoteConnection.kt:183](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L183), [197](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L197); Bondcast [GroupId.kt:7](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/protocol/GroupId.kt#L7), [SrtlaClientImpl.kt:34](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/impl/src/androidMain/kotlin/n7/bondcast/bonding/SrtlaClientImpl.kt#L34), [SrtlaClientImpl.ios.kt:39](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/impl/src/iosMain/kotlin/n7/bondcast/bonding/SrtlaClientImpl.ios.kt#L39)
- meta-stream: on Android, uses a random source that is not cryptographic. Source: [Srtla.kt:21](https://github.com/saeedkolivand/meta-stream/blob/89cfc72cedf006c4f6749b59df2024995a685f30/android/feature/engine/src/main/kotlin/com/saeedkolivand/metastream/streaming/uplink/Srtla.kt#L21), [49](https://github.com/saeedkolivand/meta-stream/blob/89cfc72cedf006c4f6749b59df2024995a685f30/android/feature/engine/src/main/kotlin/com/saeedkolivand/metastream/streaming/uplink/Srtla.kt#L49)

### REG-05

[REG-05](../#REG-05): A receiver MUST answer a REG2 that carries an unknown group ID and comes from an unregistered address with REG_NGP.

- sls-srtla: answers with REG_ERR if the address has sent a REG1 for a group that is still pending. Source: [receiver.rs:1522-1523](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1522-L1523)

### REG-06

[REG-06](../#REG-06): A sender that has no registered link and no open REG1 SHOULD send REG1 on a link where REG_NGP answered its own REG2.

- Moblin, NexusIRL, IRL Stream, Brix: does so only at the start. Later it ignores REG_NGP. Source: Moblin [SrtlaClient.swift:374](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L374), [451](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L451), [454](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L454), [466](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L466); NexusIRL [SrtlaClient.kt:271](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L271), [311](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L311), [314](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L314), [326](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L326); IRL Stream [SrtlaClient.kt:229](https://github.com/Roamery/irlstream/blob/3e0f57119166c3d84e336b7b1d3390eb449681dd/app/src/main/java/com/irlstream/app/srtla/SrtlaClient.kt#L229); Brix [SrtlaClient.kt:319](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L319), [322](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L322), [335](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L335), [343](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L343)
- gst-plugin-srtla: sends the next REG1 on its first link. Source: [srtla.rs:473](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L473), [536](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L536), [585](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L585), [589](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L589)

### REG-09

[REG-09](../#REG-09): A receiver SHOULD answer REG1 from a registered address with REG_ERR.

- Moblin, NexusIRL: never sends REG_ERR. On a registered link it ignores the REG1. Source: Moblin [SrtlaServer.swift:229](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L229), [240](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L240), [SrtlaServerClientConnection.swift:104-105](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L104-L105); NexusIRL [SrtlaServer.kt:166](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L166), [178](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L178), [410](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L410). Test result: not followed

### REG-10

[REG-10](../#REG-10): A receiver SHOULD answer REG2 for a group it knows, from an address that is registered in another group, with REG_ERR.

- Moblin, NexusIRL: on a registered link, answers a REG2 for any group with REG3. Source: Moblin [SrtlaServerClientConnection.swift:117](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L117), [120](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClientConnection.swift#L120); NexusIRL [SrtlaServer.kt:409](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L409). Test result: not followed

### REG-12

[REG-12](../#REG-12): A sender that knows its group ID SHOULD send REG2 on a link before it sends SRT datagrams there again, if it has opened a new socket for the link, or if it has declared the link dead and received nothing on it since.

- Moblin: after a reconnect, can send datagrams that were waiting before REG2. A link over a Moblink relay stays in use after its timeout until the relay is restarted. Source: [RemoteConnection.swift:159](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L159), [295](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L295), [309-310](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L309-L310), [372](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L372), [455](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/RemoteConnection.swift#L455), [SrtlaClient.swift:258](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L258), [ModelStream.swift:1120](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Various/Model/ModelStream.swift#L1120)
- NexusIRL: a link over a Moblink relay stays in use after its timeout. Source: [SrtStream.kt:282](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/SrtStream.kt#L282), [RemoteConnection.kt:150](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L150), [248](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L248), [258](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L258), [296](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L296), [360](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/RemoteConnection.kt#L360), [SrtlaClient.kt:33](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L33), [235](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L235)
- CERALIVE (Rust), openstreambox (Rust, v4.2.0-osb2): before the first REG3, can use a link in the first 5 s after it was opened without a REG2. Source: CERALIVE (Rust) [connection/mod.rs:78](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/connection/mod.rs#L78), [1228](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/connection/mod.rs#L1228), [registration/mod.rs:384](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L384), [391](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/crates/srtla-core/src/registration/mod.rs#L391), [housekeeping.rs:158](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/housekeeping.rs#L158), [sender/mod.rs:672](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/mod.rs#L672), [packet_handler.rs:419](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/packet_handler.rs#L419), [551](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/packet_handler.rs#L551); openstreambox (Rust, v4.2.0-osb2) [connection/mod.rs:1342](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/crates/srtla-core/src/connection/mod.rs#L1342), [housekeeping.rs:27](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/housekeeping.rs#L27), [packet_handler.rs:296](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/packet_handler.rs#L296)
- Brix: can still send a packet that was meant for the link when Brix declared the link dead. Source: [SrtlaClient.kt:179](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L179), [SrtlaConnection.kt:238](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L238), [323](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L323), [331](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L331), [431](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L431), [517](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L517), [622](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L622), [724](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaConnection.kt#L724)

### REG-13

[REG-13](../#REG-13): A receiver SHOULD fill the Receiver ID from a cryptographic random source.

- NexusIRL: uses a random source that is not cryptographic. Source: [SrtlaServer.kt:29](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L29), [170](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L170)

### REG-14

[REG-14](../#REG-14): A sender SHOULD wait at least one second for an answer before it sends REG1 on another link.

- freewheel: moves REG1 to another link at the next run of a timer of one second. The timer counts from the start of the program, so a REG1 that came just before it can wait much less than one second. Source: [event_loop.rs:53](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/server/event_loop.rs#L53), [limits.rs:19](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/limits.rs#L19), [sender.rs:227](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L227), [240](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L240), [324](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L324), [390](https://github.com/voila-voila-dev/freewheel/blob/b7edf64e66d1e2f1edacb8f97106bc33c49c3c72/crates/bonding-sender/src/srtla/sender.rs#L390). Test result: not followed
- irlserver (Rust), bloodbond: if no answer has come after 2 s, sends REG1 on one link. If the first REG_NGP then comes on another link, sends REG1 there at once, even if less than one second has passed. Source: irlserver (Rust) [registration.rs:253](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/crates/srtla-core/src/registration.rs#L253), [256](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/crates/srtla-core/src/registration.rs#L256), [261](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/crates/srtla-core/src/registration.rs#L261), [403](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/crates/srtla-core/src/registration.rs#L403); bloodbond [registration.blood:195](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/registration.blood#L195), [197](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/registration.blood#L197), [202](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/registration.blood#L202), [303](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/bond/registration.blood#L303)
- Bondcast: sends REG1 on another link if no answer has come after 0.5 s. Source: [GroupRegistration.kt:62](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L62), [125](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L125), [187](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L187), [190](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L190)

### REG-15

[REG-15](../#REG-15): A sender SHOULD accept REG2 only on the link of its open REG1, because a late answer to a closed REG1 could replace a group that the sender already uses on its links.

- Moblin, NexusIRL, IRL Stream, gst-plugin-srtla, Brix: accepts a REG2 on every link. Source: Moblin [SrtlaClient.swift:454](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L454), [458](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Client/SrtlaClient.swift#L458); NexusIRL [SrtlaClient.kt:310](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L310), [318](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/SrtlaClient.kt#L318); IRL Stream [RemoteConnection.kt:290](https://github.com/Roamery/irlstream/blob/3e0f57119166c3d84e336b7b1d3390eb449681dd/app/src/main/java/com/irlstream/app/srtla/RemoteConnection.kt#L290), [297](https://github.com/Roamery/irlstream/blob/3e0f57119166c3d84e336b7b1d3390eb449681dd/app/src/main/java/com/irlstream/app/srtla/RemoteConnection.kt#L297), [SrtlaClient.kt:235](https://github.com/Roamery/irlstream/blob/3e0f57119166c3d84e336b7b1d3390eb449681dd/app/src/main/java/com/irlstream/app/srtla/SrtlaClient.kt#L235); gst-plugin-srtla [srtla.rs:25](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L25), [443](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L443), [531](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L531); Brix [SrtlaClient.kt:324](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L324), [327](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L327), [333-334](https://github.com/0rb1ta/Brix/blob/08ef996b1a9b035a280545c4ebf51db5666b5b5d/bonding/src/main/kotlin/app/brix/bonding/SrtlaClient.kt#L333-L334)
- fullbars: accepts a REG2 on every link on which it sent REG1 in this round. Source: [SrtlaCore.kt:209](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L209), [776](https://github.com/AnnabelleChimpton/fullbars/blob/07d053bc687094577dcd59ff61af4e1de69ea07d/srtla-kt/src/main/kotlin/srtlakt/SrtlaCore.kt#L776)
- Bondcast: while it needs a new group, accepts a REG2 on every link. Source: [GroupRegistration.kt:75-76](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L75-L76), [81](https://github.com/i30mb1/Bondcast/blob/aee5e5d3398270df163cd203b1130f61fdc62c5b/feature/bonding/domain/src/commonMain/kotlin/n7/srtla/scheduler/GroupRegistration.kt#L81)

### SEC-02

[SEC-02](../#SEC-02): A receiver SHOULD compare the group ID in constant time, so that the time of the answer does not show how many bytes were right.

- MediaMTX branch, Moblin, NexusIRL, srtla-rs (yannismate), srt-sender: uses a hash table for the group ID, without a promise of constant time. Source: MediaMTX branch [server.go:104](https://github.com/thejoeejoee/mediamtx/blob/f3d4b760cb873cef6573b2a1beec19bf774294af/internal/servers/srtla/server.go#L104), [310](https://github.com/thejoeejoee/mediamtx/blob/f3d4b760cb873cef6573b2a1beec19bf774294af/internal/servers/srtla/server.go#L310); Moblin [SrtlaServer.swift:22](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L22), [250](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L250); NexusIRL [SrtlaServer.kt:50](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L50), [185](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L185); srtla-rs (yannismate) [receiver.rs:177](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L177), [379](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L379); srt-sender [SRT수신기.pyw:82](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L82), [118](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/%EC%88%98%EC%8B%A0%EA%B8%B0/SRT%EC%88%98%EC%8B%A0%EA%B8%B0.pyw#L118)

### SEC-03

[SEC-03](../#SEC-03): A sender SHOULD accept packets only from the address of the receiver.

- BELABOX, irlserver (C++), srt-sender, irlserver (Rust), gst-plugin-srtla, openstreambox (Rust, v4.2.0-osb2), bloodbond: does not check the source address of a datagram. Source: BELABOX [srtla_send.c:334](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L334), [528](https://github.com/BELABOX/srtla/blob/37862da3d0c13b46956efd3f88877053293d97d6/srtla_send.c#L528); irlserver (C++) [sender.cpp:328](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L328), [526](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/sender.cpp#L526); srt-sender [Srtla.kt:102](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/app/src/main/java/kr/chmbc/srtcast/Srtla.kt#L102), [151](https://github.com/dudcn/srt-sender/blob/cc8758984afc32812705987639bdbaf89321d63c/app/src/main/java/kr/chmbc/srtcast/Srtla.kt#L151); irlserver (Rust) [uplink.rs:68](https://github.com/irlserver/srtla_send/blob/2474ac4f031ccd7d707b04efe261385ba029eb2f/src/sender/uplink.rs#L68); gst-plugin-srtla [srtla.rs:278](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L278), [435](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L435), [437](https://github.com/ARV-Live/gst-plugin-srtla/blob/930eea3b4178b04ee4ce50cf865f09599433a778/src/srtla.rs#L437); openstreambox (Rust, v4.2.0-osb2) [uplink.rs:124](https://github.com/openstreambox/srtla-send-rs/blob/2cf38b809570f676c5423066e8a0e4d634edda8b/src/sender/uplink.rs#L124); bloodbond [uplink_socket.blood:10](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/srtla-send/uplink_socket.blood#L10), [75](https://github.com/irlserver/bloodbond/blob/9f415b446d2d77788b3acdc535010f2508fb6994/srtla-send/uplink_socket.blood#L75). Test result for BELABOX, irlserver (Rust), openstreambox (Rust, v4.2.0-osb2): not followed
- CERALIVE (Rust): does not check the source address of a datagram, except while it moves a link to a new socket. Source: [handoff.rs:83](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/handoff.rs#L83), [103](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/handoff.rs#L103), [uplink.rs:131](https://github.com/CERALIVE/srtla-send-rs/blob/ca92f0cf3ddbdd154d90faab53501abcec0f878a/src/sender/uplink.rs#L131). Test result: not followed

### SEC-04

[SEC-04](../#SEC-04): A receiver SHOULD limit how many groups it keeps that have not carried an SRT data packet.

- Moblin, NexusIRL, srtla-rs (yannismate): has no limit on the number of groups. Source: Moblin [SrtlaServer.swift:22](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L22), [236](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L236), [239](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServer.swift#L239), [SrtlaServerClient.swift:8](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L8); NexusIRL [SrtlaServer.kt:34](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L34), [70](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L70), [175](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L175); srtla-rs (yannismate) [receiver.rs:53](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L53), [86](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L86), [96](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L96), [166](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L166)

### SEC-05

[SEC-05](../#SEC-05): A receiver MUST limit the number of links in a group.

- Moblin, NexusIRL, srtla-rs (yannismate): has no limit on the number of links. Source: Moblin [SrtlaServerClient.swift:63](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L63), [143](https://github.com/eerimoq/moblin/blob/d7460406c1c9ee0f437585469c5dc42e323f81f0/Moblin/Media/Srtla/Server/SrtlaServerClient.swift#L143); NexusIRL [SrtlaServer.kt:252](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L252), [291](https://github.com/mesmerize08/NexusIRL/blob/c291e4ea14246a947fbff6b2ccd093edac7e15d0/transport/srt/src/main/kotlin/io/github/mesmerize08/nexusirl/transport/srt/srtla/server/SrtlaServer.kt#L291); srtla-rs (yannismate) [receiver.rs:31](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L31), [216](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L216)

### TMO-01

[TMO-01](../#TMO-01): A receiver MUST NOT remove a link for silence while an SRT datagram of 16 bytes or more, or a KEEPALIVE, arrived on it less than 4 seconds ago, or in the first 4 seconds after the link was registered.

- srtla-rs (yannismate): a KEEPALIVE of 10 bytes does not count as activity. Links are checked every 5 s and removed after 10 s or more. Source: [packets.rs:60](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L60), [66](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L66), [74](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L74), [receiver.rs:86](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L86), [96](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L96)
- sls-srtla: a KEEPALIVE with another length than 2, 10, 32 or 38 bytes does not count as activity. By default, links are removed after 10 s or more. Source: [packet.rs:285](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L285), [receiver.rs:29](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L29), [1058](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1058), [1094](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1094)

### TMO-03

[TMO-03](../#TMO-03): A receiver MUST NOT remove a group for silence of its links while one of the links is kept by rule [TMO-01](../#TMO-01).

- srtla-rs (yannismate): a KEEPALIVE of 10 bytes does not count as activity, so a group whose links send nothing else is removed. Links are checked every 5 s and removed after 10 s or more, and the group is removed together with its last link. Source: [packets.rs:60](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L60), [66](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L66), [receiver.rs:86](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L86), [96](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L96), [103](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L103). Test result: fail
- sls-srtla: a KEEPALIVE with another length than 2, 10, 32 or 38 bytes does not count as activity, so a group whose links send nothing else is removed. By default, links are removed after 10 s or more, and the group is removed together with its last link. Source: [packet.rs:285](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L285), [receiver.rs:29](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L29), [1058](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1058), [1094](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1094), [1121](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1121)

### TMO-05

[TMO-05](../#TMO-05): A receiver SHOULD NOT remove a link for silence while an SRT datagram of 16 bytes or more, or a KEEPALIVE, arrived on it less than 10 seconds ago, or in the first 10 seconds after the link was registered.

- OpenIRL: removes a link after more than 4 s of silence. Links are checked every 3 s. Source: [config.h:30](https://github.com/OpenIRL/srtla/blob/2b19d400d88f2a35ad225d2ea048c04335e69803/src/core/config.h#L30), [32](https://github.com/OpenIRL/srtla/blob/2b19d400d88f2a35ad225d2ea048c04335e69803/src/core/config.h#L32), [conn.cpp:306](https://github.com/OpenIRL/srtla/blob/2b19d400d88f2a35ad225d2ea048c04335e69803/src/core/conn.cpp#L306). Test result: not followed
- go-srtla: removes a link after 4 s of silence or more. Links are checked every 3 s. Source: [main.go:44](https://github.com/e04/go-srtla/blob/8a3b55ba562891ddc6d272cb015e136035bbffc8/main.go#L44), [46](https://github.com/e04/go-srtla/blob/8a3b55ba562891ddc6d272cb015e136035bbffc8/main.go#L46), [419](https://github.com/e04/go-srtla/blob/8a3b55ba562891ddc6d272cb015e136035bbffc8/main.go#L419). Test result: not followed
- srtla-rs (yannismate): a KEEPALIVE of 10 bytes does not count as activity. Links are checked every 5 s and removed after 10 s or more. Source: [packets.rs:60](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L60), [66](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L66), [74](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/packets.rs#L74), [receiver.rs:86](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L86), [96](https://github.com/yannismate/srtla-rs/blob/a11a8c70f9a957c6d6e1a74551fd2e884c350236/src/net/receiver.rs#L96)
- sls-srtla: a KEEPALIVE with another length than 2, 10, 32 or 38 bytes does not count as activity. By default, links are removed after 10 s or more. Source: [packet.rs:285](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/packet.rs#L285), [receiver.rs:29](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L29), [1058](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1058), [1094](https://github.com/AlexanderWagnerDev/sls-srtla/blob/f1ad125dc6e61ac804b00c83f053f6c9834462b9/crates/srtla/src/receiver.rs#L1094)

### TMO-06

[TMO-06](../#TMO-06): A receiver SHOULD NOT remove a pending group less than 10 seconds after it accepted the REG1 for it, except to make room for another group or because the SRT endpoint is lost.

- irlserver: removes a group without links when it is more than 5 s old and has not had SRT traffic. Source: [connection_registry.cpp:176](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/connection/connection_registry.cpp#L176), [receiver_config.h:22](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/receiver_config.h#L22), [27](https://github.com/irlserver/srtla/blob/877dc16e36d3fef421f9cffd345b54a526020732/src/receiver_config.h#L27). Test result: not followed
- OpenIRL, go-srtla: removes a group without links when it is more than 4 s old. Source: OpenIRL [config.h:31](https://github.com/OpenIRL/srtla/blob/2b19d400d88f2a35ad225d2ea048c04335e69803/src/core/config.h#L31), [registry.cpp:274](https://github.com/OpenIRL/srtla/blob/2b19d400d88f2a35ad225d2ea048c04335e69803/src/core/registry.cpp#L274); go-srtla [main.go:45](https://github.com/e04/go-srtla/blob/8a3b55ba562891ddc6d272cb015e136035bbffc8/main.go#L45), [430](https://github.com/e04/go-srtla/blob/8a3b55ba562891ddc6d272cb015e136035bbffc8/main.go#L430). Test result: not followed
- OpenIRL (library): removes a group without links and without an SRT connection when it is more than 4 s old. Source: [srtla_rec.cpp:741](https://github.com/OpenIRL/srt/blob/9be77b5f2e074e7c05f9a068e4068ea8e22913b3/srtcore/srtla_rec.cpp#L741), [853](https://github.com/OpenIRL/srt/blob/9be77b5f2e074e7c05f9a068e4068ea8e22913b3/srtcore/srtla_rec.cpp#L853)

## 9. History of BELABOX srtla

This section uses only the public Git history and the public repository page.

| Date | Commit | Change |
| --- | --- | --- |
| 2020-10-16 | [ee7c09ceec](https://github.com/BELABOX/srtla/commit/ee7c09ceeca7783b7be6748702ca32af49152ecb) | first public version of SRTLA |
| 2021-02-04 | [6f3925eb85](https://github.com/BELABOX/srtla/commit/6f3925eb85b0ce75d3b28e65b12e88baed222f71) | SRTLA2 |
| 2021-02-12 | [00be7d9876](https://github.com/BELABOX/srtla/commit/00be7d98769ae5a6f02348236771b9228d37cf07) | README: SRTLA2 does not work with earlier versions |
| 2023-09-27 | [36fc83e1a1](https://github.com/BELABOX/srtla/commit/36fc83e1a18664226288df37577cf99e560caf69) | faster registration |
| 2023-10-02 | [f138fb424d](https://github.com/BELABOX/srtla/commit/f138fb424d9239bc0fe70609c6f43e4963486499) | fix for a race in the registration |
| 2025-04-05 | [37862da3d0](https://github.com/BELABOX/srtla/commit/37862da3d0c13b46956efd3f88877053293d97d6) | last commit |

Table 20: Commits of BELABOX srtla

The repository was not archived on 4 December 2026.

## 10. Builds

Some tested programs were not built from the plain source of the commit in Section 1, or were not tested on Linux. For some programs, the tests ran an older commit than the one listed there.

- CERALIVE (C++): The tests ran commit [e6b5b7f215](https://github.com/CERALIVE/srtla/tree/e6b5b7f215813b6191bbf531e7a752c30bc4c2b7).
- go-irl: The tests ran commit [a0cbb260f6](https://github.com/e04/go-irl/tree/a0cbb260f66f08c23d672c5cd1d69a3ac560e053). Built with a placeholder for a web page that is not part of the receiver.
- MediaMTX branch: The tests ran commit [0e6b26620e](https://github.com/thejoeejoee/mediamtx/tree/0e6b26620e8b0e9ebcf74ad5c644702d1c5be074). Built with one changed function call in its metrics, and with placeholders for two generated files. None of this is in the code that handles SRTLA2 packets.
- Moblin: The tests ran commit [88799ee354](https://github.com/eerimoq/moblin/tree/88799ee3549e1ee5b0c5421c31c55718bfb5d06d). The tests ran on macOS. The tested programs are the SRTLA2 sender and receiver of the app, built without the rest of the app. All links of the tested sender went over stand-ins for Moblink relays.
- NexusIRL: Only the receiver and the parts that it needs were built, without the Android app.
- polyemesis: The tests ran commit [5618b3ba63](https://github.com/rainmanjam/polyemesis/tree/5618b3ba63279e79bab457d774b1581ab8162cd2). The tested program is a small wrapper around the package internal/srtla.
- irlserver (Rust): The tests ran commit [9d67175499](https://github.com/irlserver/srtla_send/tree/9d67175499b85eb38037df116838f1116d1cf95a).
- CERALIVE (Rust): The tests ran commit [c8d5df9378](https://github.com/CERALIVE/srtla-send-rs/tree/c8d5df937894eff38731f12eb8827e168db961d7).
- srtla-windows: The tests ran on Windows. The receiver was built with one more C header, which newer compilers need.
- Bond Bunny: The tests ran commit [3c0671dbcc](https://github.com/dimadesu/bond-bunny/tree/3c0671dbcc585753d3b5f5fdfb4c150eebb65430). The tested program is the native SRTLA library of the app, built for Linux, with a small stand-in for the Android part that gives it one socket per network.
- OpenIRL Relay: The tests ran commit [93c43cec79](https://github.com/OpenIRL/openirl-relay/tree/93c43cec79723495912172c95962c534d6a6f94c). The tests add one key for a stream to its database before it starts.

### 10.1. Earlier tests

The times in Section 3.5 and Section 4.2, and the links over IPv6 in Section 5, come from earlier tests that are not in results.json. In those, irlserver (C++) and OpenIRL were built with spdlog 1.15, which only changes the logging. CERALIVE (Rust) was built from commit [313015853d](https://github.com/CERALIVE/srtla-send-rs/tree/313015853d780e3d1fc1573a24996dd35ee904fd).
