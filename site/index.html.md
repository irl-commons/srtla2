# SRT Link Aggregation (SRTLA) Version 2

- **Document** draft-pjeweb-srtla2, individual draft
- **Draft of** 5 December 2026
- **Author** P. Golmann, IRL Commons

## Abstract

SRT Link Aggregation version 2 (SRTLA2) carries one Secure Reliable Transport (SRT) session over several User Datagram Protocol (UDP) paths at the same time. A sender splits the SRT datagrams over its links. A receiver collects them and passes them to an ordinary SRT endpoint. This document describes the packets, and the rules that senders and receivers need to follow to work together.

## Status of This Document

This is an individual draft, published for comments by IRL Commons. It is an independent description. SRTLA was created by the BELABOX project [BELABOX]. Neither BELABOX nor the author of any other program has written, published or approved this document. It has no formal standing in the IETF or in any other standards body.

Comments go to <https://github.com/irl-commons/srtla2/issues>. The text of this document is licensed under CC BY 4.0. The registry, the test packets and the tools are licensed under the MIT License. The licenses above cover only this document, its data files and its tools. They grant no patent rights, and IRL Commons takes no position on whether third-party patents or other rights apply to implementing or using the protocol described here. Anyone implementing or deploying it is responsible for checking applicable patents and licenses.

## 1. Introduction

Secure Reliable Transport (SRT) [SRT] sends media over one path of the User Datagram Protocol (UDP) [RFC0768]. Mobile senders often have several paths, such as two cellular modems and a Wi-Fi network, and a single one may not carry the whole stream. SRTLA2 sits between an SRT caller and an SRT listener. A sender can spread the datagrams of one SRT session over the paths it has.

SRTLA2 comes from BELABOX [BELABOX] and has been in use for several years. The BELABOX README briefly describes how the sender spreads packets over the links, how links are registered and which errors a receiver can report. It lists a more detailed technical description as a to-do. This document describes what programs need to send, accept and ignore to work together. It adds no new packet types or fields.

### 1.1. Scope

This document covers the packets on the wire, how links and groups are set up, how data and acknowledgments move, and how a link is declared dead. How a sender chooses a link for a packet is a local matter, so that part is informative.

### 1.2. Sources

The rules come from the source code of separate programs, each read at a fixed commit, from tests against running programs, and from the design of the protocol. A companion page [IMPL] names the programs, shows how each one behaves, and lists where it differs from this document. Nothing in this document depends on that page.

## 2. Terminology

The key words "MUST", "MUST NOT", "REQUIRED", "SHALL", "SHALL NOT", "SHOULD", "SHOULD NOT", "RECOMMENDED", "NOT RECOMMENDED", "MAY", and "OPTIONAL" in this document are to be interpreted as described in BCP 14 [RFC2119] [RFC8174] when, and only when, they appear in all capitals, as shown here.

- **Sender:** The side with several links. It takes SRT datagrams from a local SRT endpoint.
- **Receiver:** The side that collects the links. It exchanges SRT datagrams with an SRT endpoint.
- **Link:** One path between a sender and a receiver. The receiver identifies it by the source address it sees.
- **Group:** What a receiver keeps under one group ID, with zero or more links. A group normally carries one SRT session.
- **Address:** An IP address together with a UDP port, as the receiver of a datagram sees it. "IP address" alone means the address without the port.
- **Group ID:** A 256-byte value that names a group. The sender chooses the first 128 bytes and the receiver chooses the last 128.
- **Pending group:** A group for which the receiver has not accepted a REG2 yet. A group is pending from the REG1 that creates it until its first REG2 is accepted. This also holds at a receiver that has already registered the address of the REG1.
- **Registered:** For a receiver, a link is registered once the receiver has added its address to a group. This happens when the receiver accepts a REG2 on it. A receiver can already do it for the address that a REG1 came from. For a sender, a link is registered once the sender has accepted a REG3 on it. A link that is declared dead or gets a new socket is no longer registered.
- **Counted packet:** An SRT data packet that a receiver has accepted on a registered link, see Section 7.

Each rule in this document has a fixed ID in parentheses, such as REG-01. An ID is never used again when its rule is removed. Appendix D lists all rules. A program needs to follow these rules to work with the others. Not every program does; [IMPL] lists the differences.

## 3. Overview

```text
+----------+     +--------+             +----------+     +----------+
|          |     |        |   link 1    |          |     |          |
|   SRT    |     | SRTLA  |<----------->|  SRTLA   |     |   SRT    |
|  caller  |<--->| sender |   link 2    | receiver |<--->| listener |
|          |     |        |<----------->|          |     |          |
|          |     |        |   link 3    |          |     |          |
|          |     |        |<----------->|          |     |          |
+----------+     +--------+             +----------+     +----------+
```

Figure 1: One SRT session over three links

A sender first creates a group on one link, then adds its other links to that group. After that it normally sends each SRT datagram over one link of its choice. The receiver passes the datagrams on unchanged. SRT itself handles ordering, loss and encryption.

## 4. Packet Formats

Each UDP [RFC0768] datagram carries exactly one SRT datagram or one SRTLA2 packet. All numbers are in network byte order (big-endian).

### 4.1. Classification

A valid SRT datagram has at least 16 bytes, and a valid SRTLA2 packet has a length from Table 1. A valid datagram is identified in three steps:

1. If the top bit of byte 0 is clear, the datagram is SRT data.
2. Otherwise bytes 0 and 1 form a 16-bit number. If it is a type in Table 1, the datagram is an SRTLA2 packet.
3. Otherwise the datagram is an SRT control packet.

Programs also check the length of a packet, and whether it fits their role and state. Section 12 covers what they do with other datagrams.

On the wire, the SRT control types listed in [SRT] are 0x8000 to 0x8008 and 0xFFFF. None of them is an SRTLA2 type. This document refers to two of them by name: an SRT acknowledgment (SRT ACK) has the type 0x8002, and an SRT negative acknowledgment (SRT NAK) has the type 0x8003. ACK without the word SRT means the SRTLA2 packet.

| Type | Name | Direction | Length in bytes |
| --- | --- | --- | --- |
| 0x9000 | KEEPALIVE | both | 2 or more |
| 0x9100 | ACK | receiver to sender | 4 + 4 * N |
| 0x9200 | REG1 | sender to receiver | 258 |
| 0x9201 | REG2 | both | 258 |
| 0x9202 | REG3 | receiver to sender | 2; 32 if padded |
| 0x9210 | REG_ERR | receiver to sender | 2; 32 if padded |
| 0x9211 | REG_NGP | receiver to sender | 2; 32 if padded |
| 0x9212 | REG_NAK | none, reserved | not defined |

Table 1: SRTLA2 packet types

A receiver can pad a REG3, REG_ERR or REG_NGP with zero bytes to 32 bytes, if the packet that it answers is at least 32 bytes long (rule SEC-07). Some receivers also pad the answer to a KEEPALIVE of 2 or 10 bytes in this way, which goes against rule SEC-07. [IMPL] lists which ones. A sender MUST treat a REG3, REG_ERR or REG_NGP, or a KEEPALIVE of 2 or 10 bytes, that is padded with zero bytes to 32 bytes the same as the packet without padding, in everything that concerns registration and whether a link is alive (FMT-03). A padded KEEPALIVE of 2 bytes has the same bytes as a padded KEEPALIVE of 10 bytes with a time stamp of zero. For the round-trip time see rule EXT-03.

REG_NAK is reserved. According to the BELABOX README, a receiver sends it to refuse a REG1 permanently, with an optional error text. No receiver is known to send it, and senders disagree on what it means. A receiver MUST NOT send REG_NAK (FMT-04).

### 4.2. REG1

```text
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9200         |      Sender ID bytes 0-1      |
 +-------------------------------+-------------------------------+
 |                     Sender ID bytes 2-125                     |
 +-------------------------------+-------------------------------+
 |    Sender ID bytes 126-127    |        Filler bytes 0-1       |
 +-------------------------------+-------------------------------+
 |                       Filler bytes 2-125                      |
 +-------------------------------+-------------------------------+
 |      Filler bytes 126-127     |
 +-------------------------------+
```

Figure 2: REG1

REG1 asks the receiver to create a group. A sender MUST send REG1 with a length of exactly 258 bytes (REG-01). A receiver MUST NOT create a group for a REG1 that is not 258 bytes long (FMT-01).

- **Sender ID:** 128 bytes chosen by the sender.
- **Filler:** 128 bytes that the receiver replaces.

### 4.3. REG2

```text
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9201         |      Sender ID bytes 0-1      |
 +-------------------------------+-------------------------------+
 |                     Sender ID bytes 2-125                     |
 +-------------------------------+-------------------------------+
 |    Sender ID bytes 126-127    |     Receiver ID bytes 0-1     |
 +-------------------------------+-------------------------------+
 |                    Receiver ID bytes 2-125                    |
 +-------------------------------+-------------------------------+
 |   Receiver ID bytes 126-127   |
 +-------------------------------+
```

Figure 3: REG2

REG2 carries the complete group ID. The receiver sends it to answer REG1. The sender sends it to add a link to the group. Its length is exactly 258 bytes. The rules for REG1 and REG2 in Section 5 concern packets of this length only. A receiver MUST NOT register a link for a REG2 with a UDP payload length other than 258 bytes, or answer it with REG3 if the address is not registered (FMT-02). A receiver SHOULD NOT send REG3 on a registered link for a REG2 with a UDP payload length other than 258 bytes (FMT-08). This is only a recommendation because no correct sender sends such a REG2. What else a receiver does with a REG1 or REG2 of another length is open.

### 4.4. REG3, REG_ERR and REG_NGP

```text
  0                   1
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5
 +-------------------------------+
 |             Type              |
 +-------------------------------+
```

Figure 4: REG3, REG_ERR and REG_NGP

A receiver sends REG3 (0x9202) to confirm a link, REG_ERR (0x9210) to refuse a request, and REG_NGP (0x9211) when it does not know the group.

### 4.5. ACK

```text
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9100         |         Reserved = 0          |
 +-------------------------------+-------------------------------+
 |                       Sequence Number 1                       |
 +---------------------------------------------------------------+
 :                              ...                              :
 +---------------------------------------------------------------+
 |                       Sequence Number N                       |
 +---------------------------------------------------------------+
```

Figure 5: ACK

An ACK lists SRT data packets that arrived on the link it is sent on. Each entry is a 31-bit SRT sequence number with the top bit clear. There is no count field: N is the number of 4-byte entries from byte offset 4 on, and is at least 1. Rule ACK-02 limits it to 10. An ACK with 10 entries has 44 bytes.

A receiver MUST set Reserved in an ACK to zero (FMT-05). A receiver MUST NOT add padding to an ACK (FMT-06). Padding would be read as sequence number 0. How a sender reads an ACK whose length is not a multiple of 4 is open.

### 4.6. KEEPALIVE

```text
  0                   1                   2                   3
  0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4 5 6 7 8 9 0 1
 +-------------------------------+-------------------------------+
 |         Type = 0x9000         |      Timestamp bytes 0-1      |
 +-------------------------------+-------------------------------+
 |                      Timestamp bytes 2-5                      |
 +-------------------------------+-------------------------------+
 |      Timestamp bytes 6-7      |         Magic = 0xC01F        |
 +-------------------------------+-------------------------------+
 |        Version = 0x0001       |    Connection ID bytes 0-1    |
 +-------------------------------+-------------------------------+
 |    Connection ID bytes 2-3    |        Window bytes 0-1       |
 +-------------------------------+-------------------------------+
 |        Window bytes 2-3       |      In Flight bytes 0-1      |
 +-------------------------------+-------------------------------+
 |      In Flight bytes 2-3      |         RTT bytes 0-1         |
 +-------------------------------+-------------------------------+
 |         RTT bytes 2-3         |      NAK Count bytes 0-1      |
 +-------------------------------+-------------------------------+
 |      NAK Count bytes 2-3      |       Bitrate bytes 0-1       |
 +-------------------------------+-------------------------------+
 |       Bitrate bytes 2-3       |
 +-------------------------------+
```

Figure 6: Extended KEEPALIVE

A KEEPALIVE is the type, followed by a payload that can be empty. The payload has no fixed format. A sender can put in it whatever it needs, and a receiver that follows rule KA-03 sends it back. Three forms are in use, with the fields below. The bare form has no payload (2 bytes). The timestamp form ends after Timestamp (10 bytes). The extended form is 38 bytes.

- **Timestamp:** Eight bytes that belong to the sender and come back in the answer. They are normally its clock in milliseconds. A receiver MUST NOT act differently because the time stamp differs from its own clock (FMT-07).
- **Magic, Version:** Mark the extended form.
- **Connection ID:** Number of the link at the sender.
- **Window, In Flight:** The sender's window, in thousandths of a packet, and the number of packets sent but not yet acknowledged. Both are signed numbers in two's complement. They are local values of the sender, see Section 10.
- **RTT:** Round-trip time in milliseconds.
- **NAK Count:** Number of NAKs counted for this link.
- **Bitrate:** Bytes per second.

Some receivers answer with a new 2-byte packet, so a sender cannot rely on the time stamp coming back.

## 5. Registration

### 5.1. Creating a group

```text
  Sender                                          Receiver
    |                                                |
    |  REG2 with an unknown group ID on link 1       |
    |----------------------------------------------->|
    |                                  REG_NGP       |
    |<-----------------------------------------------|
    |  REG1 with Sender ID on link 1                 |
    |----------------------------------------------->|
    |                                                |
    |                REG2 with Sender ID and         |
    |                Receiver ID on link 1           |
    |<-----------------------------------------------|
    |                                                |
    |  REG2 with the group ID on link 1              |
    |----------------------------------------------->|
    |                                  REG3 link 1   |
    |<-----------------------------------------------|
    |                                                |
    |  REG2 with the group ID on link 2              |
    |----------------------------------------------->|
    |                                  REG3 link 2   |
    |<-----------------------------------------------|
    |                                                |
```

Figure 7: Creating a group and adding a second link, one possible order

1. The sender chooses the Sender ID and sends REG1 on one link where its probe got REG_NGP (Section 5.2).
2. The receiver keeps the 128-byte Sender ID, chooses the Receiver ID, and answers with REG2 to the address the REG1 came from. The group then exists at the receiver. A receiver that cannot send the REG2 can drop the group again.
3. The sender checks the REG2 and sends REG2 with the full group ID on all its links. It does not need to wait for REG3 on the first link.
4. The receiver answers each accepted REG2 with REG3. That link is now registered.

A receiver that accepts a REG1 MUST answer with a REG2 that has the Sender ID of that REG1 in bytes 2 to 129 (REG-16). A sender MUST ignore a REG2 from the receiver unless bytes 2 to 129 are a Sender ID that it sent for its current attempt to create a group, including probes sent before REG1 as part of that attempt (REG-02). The current attempt is the last one that the sender began. An accepted REG2 or a REG3 does not end it, only a new attempt does. A later REG2 for it is a late answer if its link has no open REG1 (rule REG-15). An attempt is this:

- It begins with the first probe for a new group. If a probe on a link has already been answered, the sender can begin the attempt with REG1 on that link (rule REG-19).
- Before the first REG1 of an attempt, the Sender IDs of its probes (bytes 2 to 129 of each) belong to the attempt as soon as they are sent. The first REG1 adds its own Sender ID, which can be that of a probe or another one, and then the set is complete.
- A REG1 after the first REG1 of the current attempt belongs to the same attempt if it has the same Sender ID, on any link. If it has another Sender ID, it begins a new attempt, which has no probes of its own. Rule REG-19 applies to this REG1 too.
- A probe after the first REG1 of the current attempt adds no Sender ID to it. But a sender can begin a new attempt with this probe. Only the sender knows if it does, and nothing on the wire shows it.
- When a new attempt begins, the Sender IDs of the one before no longer belong to it. One of them belongs to the new attempt only when the sender sends it again in the new attempt. The sender then cannot tell a late answer to the old attempt from one to the new attempt. Sending from a new port avoids this.
- A REG2 with the stored ID of an earlier group, which can join that group again, belongs to no attempt. It begins none, ends none and adds no Sender ID.

A REG1 is open from the moment it is sent. It is closed when the sender accepts a REG2 for it (rules REG-02 and REG-15), when the sender sends REG1 on another link, when the sender gives up on it, or when the sender begins a new attempt. A sender SHOULD wait at least one second for an answer before it sends REG1 on another link (REG-14). It can also send REG1 again on the same link. On another link it sends REG1 only after its probe on that link has been answered (rule REG-19). Each REG1 that a receiver accepts creates one more group there, and the groups that are not used stay until they expire or the receiver removes them to make room.

A REG1 or its REG2 can get lost. A sender that gets no REG2 sends REG1 again, on the same link or on another one, within rules REG-14, REG-19 and ERR-03. If only the REG2 was lost, the receiver still has the pending group of the first REG1. It then either refuses a REG1 from the same address with REG_ERR, sends the same REG2 again if the Sender ID is the same, or creates a second group, see Section 5.3. A sender that is refused can send REG1 on another link, or from a new port on the same link, after a probe there (rule REG-19). It can also repeat the REG1 until the receiver has removed the pending group. This can take 10 seconds or more (rule TMO-06).

A sender SHOULD accept REG2 only on the link of its open REG1 (REG-15), because a late answer to a closed REG1 could replace a group that the sender already uses on its links. A sender can still take a late answer of its current attempt (rule REG-02). This works only if it then uses that group on all its links. A receiver can refuse a link that is still registered in the old group, see Section 5.3.

A sender MUST send the complete 256-byte group ID in each REG2 that adds a link (REG-03).

A sender SHOULD fill the Sender ID from a cryptographic random source (REG-04). A receiver SHOULD fill the Receiver ID from a cryptographic random source (REG-13). A program without such a source still works, but its group IDs are easier to guess, see Section 15.1.

### 5.2. Probing

To probe a link before sending REG1 there, a sender sends REG2 with a group ID that the receiver does not know, normally a random one. The receiver answers REG_NGP, and the sender then sends REG1 on that link. This shows that the receiver can be reached on that link before any group is created. A sender that still has the ID of an earlier group can send that ID. If the receiver still has the group, the link joins it.

```text
  Sender                                          Receiver
    |                                                |
    |  REG2 with an unknown group ID                 |
    |----------------------------------------------->|
    |                                  REG_NGP       |
    |<-----------------------------------------------|
    |  REG1                                          |
    |----------------------------------------------->|
    |                                  REG2          |
    |<-----------------------------------------------|
    |                                                |
```

Figure 8: Probing before REG1

A receiver MUST answer a REG2 that carries an unknown group ID and comes from an unregistered address with REG_NGP (REG-05).

A sender SHOULD NOT send REG1 on a link unless REG_NGP has come back on that link, to the same socket, in answer to a REG2 that the sender sent from that socket (REG-19). A sender that follows this rule probes each link, and probes again after it opens a new socket for a link. One such REG_NGP is enough for later REG1 on that link from the same socket. A REG2 with the stored ID of an earlier group counts as a probe too (rule REG-18). A sender that follows rule REG-19 goes on probing while its probes get no answer, within rule ERR-03. Some senders in use start with REG1 without a probe, or send REG1 when their probes have had no answer for some time. [IMPL] lists which ones.

A sender that has no registered link and no open REG1 SHOULD send REG1 on a link where REG_NGP answered its own REG2 (REG-06). It can wait about five seconds first, for example for the answers on its other links, and then pick one of them. A sender that has just stored a group ID can wait for a REG3 in the same way before it asks for another group. Senders that look at their timers once a second can need a second more.

A sender whose links are all dead SHOULD send REG2 with its group ID before it sends REG1 (REG-18). If the receiver still has the group, the links join it again and the SRT session can go on. If it does not, it answers REG_NGP at once. A program that ends the SRT session and starts a new one is a new sender here. Section 12.1 covers what a sender can do if nothing answers.

What a sender does with any other REG_NGP is open, see Section 12.1.

### 5.3. Receiver answers

| Packet | Condition | Answer |
| --- | --- | --- |
| REG1 | accepted | REG2 |
| REG1 | address registered in a group | REG_ERR |
| REG1 | no room for another group | REG_ERR |
| REG2 | group unknown, address not registered | REG_NGP |
| REG2 | group known, address new, room for a link | REG3 |
| REG2 | address registered in this group | REG3 |
| REG2 | group known, address registered in another group | REG_ERR |
| REG2 | address not registered, but it sent REG1 for another group | open |
| REG2 | link limit reached | REG_ERR |
| REG2 | group unknown, address already registered | open |

Table 2: Receiver answers to registration packets

A receiver that gets a second REG1 from the same address before the link is registered can refuse it with REG_ERR, create a second group, or, if the REG1 has the same Sender ID, send the REG2 of the first group again (rule REG-16). A receiver can also drop a REG1 or REG2 without an answer once it reaches its limit for that IP address (rule SEC-06).

A receiver SHOULD accept at least 8 links in a group (REG-17). It can still refuse a link for another reason, such as a limit for each IP address. Without such a reason a sender can use 8 paths. A receiver that refuses the eighth link from one IP address may only have such a limit.

A receiver MUST answer an accepted REG2 with REG3 to the address the REG2 came from (REG-07).

A receiver MUST answer a repeated REG2 from a link that is already in the same group with REG3 (REG-08).

A receiver SHOULD answer REG1 from a registered address with REG_ERR (REG-09).

A receiver SHOULD answer REG2 for a group it knows, from an address that is registered in another group, with REG_ERR (REG-10).

A sender can meet the open case of Table 2 when it sends REG1 on two links, gets a REG2 on both, and uses only one of the groups. On the other link it then sends REG2 for the group it uses, from an address that has asked for a different one. The receiver can accept the link or answer with REG_ERR. After a REG_ERR, the link can join after the unused group has been removed, or at once from a new port, because the receiver then sees a new address.

A repeated REG2 counts as activity of the link in some receivers only. A sender MUST NOT use a repeated REG2 in place of KEEPALIVE (REG-11).

### 5.4. Addresses and NAT

A receiver knows a link by its source address. If a Network Address Translation (NAT) device changes it, the receiver no longer recognizes the packets and drops them. A sender that knows its group ID SHOULD send REG2 on a link before it sends SRT datagrams there again, if it has opened a new socket for the link, or if it has declared the link dead and received nothing on it since (REG-12). Datagrams that it sends before that can get lost, and SRT sends them again. Rule DATA-01 covers whether it then waits for REG3. The receiver gets no packet when the sender declares a link dead. When the sender tries again is up to the sender, within rule ERR-03.

A late packet on a dead link can show that the link still works. How far a sender can trust it depends on the packet:

- A packet shows this if it answers something that the sender sent on this link and from this socket after it declared the link dead. Examples are a REG3, or a KEEPALIVE with a time stamp from that time. A late REG3 needs care, see Section 12.1.
- Any other ACK, KEEPALIVE or SRT datagram can have left the receiver before it removed the link, see Section 6.1.
- REG_ERR and REG_NGP show the opposite. A REG2 only answers a REG1. A packet that arrives on an earlier socket or on another link shows nothing about this one.

In the last two cases it is best to send REG2 as well. This costs little: a receiver that still has the link answers with REG3 (rule REG-08).

The old entry at the receiver stays until its timeout and still counts toward the link limit.

## 6. Data Transfer

The rules of this section concern SRT datagrams of the sizes in Section 13.4.

A sender SHOULD send SRT datagrams only on registered links (DATA-01). From a REG3, the sender knows that the receiver has accepted the link. A sender can send earlier if it can afford to lose the datagram, for example an SRT handshake that the SRT caller repeats. A receiver drops an SRT datagram from an address that is not one of its links. So an early datagram is either dropped, or forwarded if the receiver has already registered the address.

A receiver MUST forward each SRT datagram from a registered link to the SRT endpoint without changing its bytes, except that it can drop a repeated SRT NAK packet (DATA-02). A repeated packet is one whose bytes after the SRT header are the same as those of an earlier one of the group. It can hold a datagram back for a short time, but not until some later packet arrives, which may never come. Each group has its own UDP socket to the SRT endpoint, so the endpoint sees one peer address per group.

A receiver sends SRT datagrams that come from the SRT endpoint back to the sender. A receiver MUST send each SRT ACK packet from the SRT endpoint on all registered links of the group (DATA-03). A receiver sends an SRT NAK on all registered links, on some of them, or on one link like any other datagram. Which link gets every other datagram is up to the receiver. Receivers in use send it to one address, normally that of the link that was used last. In such a receiver, an SRT datagram always counts as use. Whether registration packets and KEEPALIVE count is open. This use is separate from the timers in Section 8: a packet can count for one and not for the other. A receiver SHOULD NOT change the bytes of an SRT datagram from the SRT endpoint (DATA-06). It is only a recommendation because a receiver in use pads short ones with zero bytes.

A sender MUST forward SRT datagrams from the receiver to its SRT endpoint without changing their bytes, except that it can drop a repeated copy of an SRT control packet (DATA-04). A copy has the same UDP payload, SRT header included, as a packet that arrived before on any link of the group. A sender MUST NOT pass an SRTLA2 ACK or KEEPALIVE to its SRT endpoint (DATA-05). A sender SHOULD NOT pass a REG2, REG3, REG_ERR or REG_NGP to its SRT endpoint either (DATA-07). They are not SRT packets. This includes padded ones. It is only a recommendation because senders in use pass some of them on.

### 6.1. Loss of the SRT endpoint

This section is informative. A receiver can lose its SRT endpoint while all links work, for example when a send or a receive on the socket to the endpoint fails. It can then remove the group at once, or keep it and wait for the endpoint to come back.

The sender gets no packet about the removal. The sender sees that its packets get no answer, declares the links dead and sends REG2. The receiver answers REG_NGP. The sender then starts again with REG1, see Section 12.1.

A receiver can still send return traffic for a removed link for a while. A sender can see packets on a link that the receiver no longer knows.

### 6.2. Order of packets

This section is informative. It is about the SRT endpoints. Nothing in it changes the packets of SRTLA2.

The links have different delays, so SRT data packets often arrive in another order than the one they were sent in. A receiver does not have to sort them. The SRT endpoint sorts them by their sequence numbers.

An SRT endpoint can treat a packet that is only late as lost. Under Section 4.8.2 of [SRT], a NAK can be sent as soon as a gap in the sequence numbers is seen. The SRT sender then sends the packet a second time, although the first copy is still on its way. This costs capacity.

Two settings of the SRT endpoint behind the receiver matter here:

- **Wait before the first NAK:** Some SRT libraries can wait until a number of later packets has arrived ([SRTOPTIONS], SRTO_LOSSMAXTTL). It is off by default. In the code of the library that [SRTOPTIONS] belongs to, the number in use shrinks while packets come in order and grows when one comes late. So it can be too small again at the next change between links. Some libraries made for SRTLA2 keep it at its largest value. Some also limit the wait by time.
- **Repeated NAK:** Section 4.8.2 of [SRT] describes periodic NAK reports, which name all packets that are missing at that moment. Under Section 7.1 of [SRT], about live streaming, they need to be on. Such a report can name packets for which the wait before the first NAK has not ended yet. Some libraries made for SRTLA2 leave these out of the report. Others send no periodic report, so a lost NAK is not sent again.

A longer wait leaves less time to get a lost packet again. If a lost packet is to come back in time, the SRT latency has to cover the difference between the delays of the links, the wait, and one retransmission.

## 7. SRTLA ACK

A receiver MUST count each SRT data packet on the registered link it arrived on, including repeated and retransmitted packets (ACK-01). A receiver MUST send an ACK on a link when it has counted 10 packets there since its last ACK, without waiting for another packet (ACK-02). A receiver SHOULD send this ACK within one second after it has counted the tenth packet (ACK-06). An ACK MUST hold one sequence number for each packet counted on its link since the last ACK on that link, with repeats (ACK-05). An ACK SHOULD list its sequence numbers in order of arrival (ACK-07). The first ACK covers the packets counted on the link before it. The order of arrival is the order in which the receiver reads the datagrams from its socket. Rule ACK-07 is only a recommendation because the senders in use look up each number on its own. Rules ACK-02 and ACK-06 are about the time of the ACK and do not depend on the order of its entries.

A receiver can send a shorter ACK earlier, with 1 to 9 entries. Most receivers in use send exactly 10 entries, so a sender cannot count on a shorter one.

Each entry means that one copy of the packet with that sequence number arrived at the receiver on the link of the ACK. It does not mean that the SRT endpoint has the packet. A sender can use the entries to count the packets in flight on each link. How it counts is up to the sender, see Section 10: packets do not show the count, and a sender that ignores ACK works with every receiver. An ACK can get lost, and a lost ACK is not sent again.

A sender SHOULD NOT react to a missing ACK for up to 9 packets as it does to an SRT NAK, or declare the link dead for it, because the receiver may be waiting for a full batch (ACK-04). It is only a recommendation because a wrong reaction hurts only the sender's own link. The packets can count as in flight, and the sender can stop counting them after some time.

## 8. Keepalive and Timeouts

### 8.1. Keepalive

A sender MUST NOT let 4 seconds pass on a registered link without sending an SRT datagram or a KEEPALIVE there (KA-01). A sender SHOULD send KEEPALIVE about once per second on a link that carries nothing else (KA-05). It can send KEEPALIVE on busy links too. A program that checks once per second and counts in whole seconds leaves gaps of up to about 3 seconds.

A receiver MUST answer each KEEPALIVE that arrives on a registered link, on that link (KA-02). The answer to a KEEPALIVE SHOULD start with all bytes of that KEEPALIVE (KA-03). A receiver that also follows rule SEC-07 sends back an exact copy. A sender that measures the round-trip time needs its time stamp back, and other data in the payload comes back in the same way. Some receivers in use answer with a new 2-byte packet instead.

A sender MUST recognize a KEEPALIVE of any length as a KEEPALIVE (KA-04). This does not depend on the form that the sender itself sends. A sender SHOULD treat a KEEPALIVE that the receiver sends on a registered link as a sign that the link works (KA-06). A 2-byte packet from a receiver that does not return the payload can be the only one that comes back on an idle link. Its bytes are those of a 2-byte KEEPALIVE that the receiver sends on its own (Section 11.3), so a sender cannot tell the two apart. The sender can still prefer other links, for example because its data gets lost on this one. A sender that gives up on a link can open a new socket for it, so its next REG2 can come from another port.

A KEEPALIVE gives a round-trip time, or shows that packets of the sender arrive, only if it carries a time stamp that the sender has sent on this link.

### 8.2. Timers and limits

A receiver removes a link that has been silent for its timeout, and a group without links after another time. Both times are up to the receiver within the rules below. A receiver that checks its links every few seconds keeps a link a few seconds longer than its timeout. The timeout of a sender is its own choice too. Senders in use declare a link dead after 4 to 8 seconds without a packet from the receiver.

A receiver MUST NOT remove a link for silence while an SRT datagram of 16 bytes or more, or a KEEPALIVE, arrived on it less than 4 seconds ago, or in the first 4 seconds after the link was registered (TMO-01). A receiver SHOULD NOT remove a link for silence while an SRT datagram of 16 bytes or more, or a KEEPALIVE, arrived on it less than 10 seconds ago, or in the first 10 seconds after the link was registered (TMO-05). A sender can be silent for almost 4 seconds (rule KA-01), so one lost KEEPALIVE can make it almost 8. A new link gets the same time before its first packet. The time counts from the last such packet, or from the registration if that is later. This document doesn't cover whether other packets also count as activity.

A receiver MUST NOT remove a group for silence of its links while one of the links is kept by rule TMO-01 (TMO-03). So SRT datagrams and KEEPALIVE keep the link, and the link keeps the group. Other packets can refresh only the link or only the group. The end of a group is also the end of its links, so removing a group for silence in that time goes against rule TMO-05 too. A group can still end for another reason, such as the loss of the SRT endpoint (Section 6.1).

A receiver MUST NOT remove a pending group less than 4 seconds after it sent the REG2 for it, except to make room for another group or because the SRT endpoint is lost (TMO-04). The 4 seconds start with the first REG2 that the receiver sends for the group. They give the sender time to join, even if the REG2 that it sends is lost once. A REG_NGP that answers a valid REG2 from an unregistered address shows that the group is unknown. Silence is inconclusive. KEEPALIVE does not show this, because a receiver does not have to answer it before the link is registered. A receiver SHOULD NOT remove a pending group less than 10 seconds after it accepted the REG1 for it, except to make room for another group or because the SRT endpoint is lost (TMO-06). Some senders wait about 5 seconds before they go on (rule REG-06).

Rules TMO-01, TMO-03 and TMO-05 begin when a link is registered. Rules TMO-04 and TMO-06 are about the pending group and end with its first accepted REG2. Where a receiver registers the address of the REG1, all of them apply side by side until then. When the last link of a group that is not pending is dead, the group can disappear at any time. A sender that comes back later needs to be ready for REG_NGP.

A receiver that answers a REG1, REG2 or KEEPALIVE SHOULD send the answer within one second after that packet arrived (TMO-07). A sender sends KEEPALIVE about once per second, so a later answer looks like the answer to the next one. Other rules cover whether there is an answer at all. A test can treat an answer as missing if it has not arrived within one second plus the time on the path.

## 9. States

This section is informative. It shows the rules of the sections above as two diagrams. The sender diagram shows one possible sender. Other senders have other paths, see Section 12.1.

### 9.1. Sender link

```text
                 +------------------+
                 |     Probing      |<-------------------+
                 |    sends REG2    |                    |
                 +------------------+                    |
                   |              |                      |
           REG_NGP |              | REG3                 |
                   v              |                      |
          +------------------+    |                      |
          |  Waiting for ID  |    |                      |
          |    sends REG1    |    |                      |
          +------------------+    |                      |
                   |              |                      |
     accepted REG2 |              |                      |
                   v              |                      |
          +------------------+    |                      |
          |     Joining      |    |                      |
          |    sends REG2    |    |                      |
          +------------------+    |                      |
                   |              |                      |
              REG3 |              |                      |
                   v              v                      |
                 +------------------+      silence       |
                 |    Registered    |--------------------+
                 +------------------+
```

Figure 9: States of one sender link

Only one link has an open REG1 at a time, and a retry can use another link. Once the sender knows the group ID, the other links send REG2 with it too, and wait for REG3.

| State | Event | Next state |
| --- | --- | --- |
| Probing | REG_NGP for its REG2 on this link, no link registered | Waiting for ID |
| Probing | REG3 | Registered |
| Probing | sender learns the group ID on another link | Joining |
| Waiting for ID | REG2 that the sender accepts (rules REG-02 and REG-15) | Joining |
| Waiting for ID | no REG2 in time | Probing |
| Joining | REG3 | Registered |
| Joining | REG_NGP for its REG2 on this link, no link registered, wait for REG3 is over | Waiting for ID |
| Joining | no REG3 in time | Probing, with the known group ID |
| Registered | nothing received for the timeout | Probing, with the known group ID |

Table 3: Sender link transitions

### 9.2. Receiver group

```text
                   +----------------------+
             REG1  |       Pending        |  group timeout
            ------>| no REG2 accepted yet |--------------+
                   +----------------------+              |
                              |                          |
                         REG2 |                          |
                              v                          v
                        +-----------+              +-----------+
                        |  Active   |              |  Removed  |
                        |  links    |              |           |
                        +-----------+              +-----------+
                           |     ^                       ^
             last link out |     | REG2                  |
                           v     |                       |
                        +-----------+   group timeout    |
                        |   Empty   |--------------------+
                        |  no link  |
                        +-----------+
```

Figure 10: States of a receiver group

Pending is the time before the first accepted REG2, where rules TMO-04 and TMO-06 apply. A receiver can register the address of the REG1 already in this state. Rules TMO-01 and TMO-05 then apply to this link as well, and it counts as a link of the group. Empty is the time after the last link of a group that was active before is dead. It has no minimum.

The figure leaves out the removal of a group to make room and the loss of the SRT endpoint.

## 10. Link Selection

This section is informative. How a sender picks a link for each packet is local to the sender. The receiver cannot see it, so senders are free to differ.

## 11. Extensions

No extension below is negotiated. Each one works with a peer that does not know it, and each section covers what such a peer does.

### 11.1. KEEPALIVE with a time stamp

A 10-byte KEEPALIVE has a time stamp in bytes 2 to 9. Only its sender reads it, so any clock that measures elapsed time works. The sender gets the round-trip time from the answer. A receiver does not need to know the form. A receiver that follows rule KA-03 returns the bytes. Some receivers send a new 2-byte packet instead, which has no time stamp. A sender reads a time stamp only from an answer of 10 bytes or more, and only if it can match the answer to a KEEPALIVE that it sent.

### 11.2. KEEPALIVE with link statistics

A 38-byte KEEPALIVE adds the statistics in Section 4.6. A receiver that reads the statistics in a KEEPALIVE MUST first check its length, magic number and version (EXT-01). Bytes 2 to 9 have the same meaning as in the 10-byte form. A receiver that does not read the statistics answers the packet like any other KEEPALIVE (rule KA-02).

This extension reports sender observations. Capacity estimation and encoder bitrate control are outside this document.

The statistics come from the sender without any protection, so a receiver cannot know that they are true.

### 11.3. KEEPALIVE from the receiver

A receiver can send KEEPALIVE on its own, for example to a link that has been silent. A sender recognizes it as a KEEPALIVE (rule KA-04) and takes it as a sign that the link works (rule KA-06). Bytes 2 to 9 of such a packet are not a time stamp of the sender. A sender SHOULD NOT compute a round-trip time from a KEEPALIVE whose bytes 2 to 9 are all zero or are later than its own clock (EXT-03). It is only a recommendation because a wrong time hurts only the sender itself. Which other values a sender uses is open.

### 11.4. Adding an extension

A peer that gets a type from 0x9000 to 0x9FFF that it does not know can drop the datagram or pass it to its SRT endpoint. A program MUST NOT send an SRTLA2 peer a packet of its own with a type from 0x9000 to 0x9FFF that this document does not list, unless the peer has shown that it understands the type (EXT-04). How a peer shows this is up to the extension. SRT datagrams that a program only passes on are not packets of its own. The types that this document lists are 0x9000, 0x9100, 0x9200 to 0x9202 and 0x9210 to 0x9212. The last one, REG_NAK, has no meaning that a peer can rely on, so it is of no use for an extension.

New fields therefore fit best in the payload of KEEPALIVE. A receiver that follows rule KA-03 returns them like any other payload, even if it does not know them. [RFC6709] and [RFC9170] explain how such an extension point stays usable.

## 12. Errors and Unknown Packets

| Input | Sender or receiver | Action |
| --- | --- | --- |
| Datagram shorter than 2 bytes | receiver | drop |
| REG1 that is not 258 bytes | receiver | no group (rule FMT-01). The rest is open |
| REG2 that is not 258 bytes | receiver | no link, and no REG3 to an address that is not registered (rule FMT-02). It SHOULD NOT answer with REG3 on a registered link either (rule FMT-08). The rest is open |
| Datagram from an unknown address, not REG1 or REG2 | receiver | drop without answer (rule ERR-01) |
| Datagram shorter than 16 bytes, no SRTLA2 packet | receiver | drop (rule ERR-02) |
| REG2 with a Sender ID that the sender did not send for its current attempt | sender | drop (rule REG-02) |
| REG_NGP while a link is registered | sender | keep the group in use. See Section 12.1 |
| REG_ERR | sender | the request was refused. The sender can wait, try again within rule ERR-03, or stop |
| REG_NAK | sender | open, see Table 1 |

Table 4: Handling of bad input

A receiver MUST NOT answer a datagram from an unknown address unless it is a REG1 or REG2 of 258 bytes (ERR-01). This keeps the receiver from being used to send traffic to others.

A receiver SHOULD drop a datagram that is shorter than 16 bytes and is not an SRTLA2 packet (ERR-02), because the SRT header alone has 16 bytes and a shorter datagram cannot be an SRT packet.

A sender that repeats REG1 or REG2 on a link SHOULD do so at most once per second (ERR-03). Each repeat can cost the receiver an answer, and each REG1 a group, within the limit of rule SEC-06. Many senders use a timer of one second that already runs when the first packet is sent, so their first repeat comes early. For that first repeat, this is a reason not to follow the recommendation, but rule ERR-03 has no exception for it.

### 12.1. Recovery after a lost group

This section is informative. After a restart, a receiver does not know the old group. It answers a REG2 from an unregistered address with REG_NGP (rule REG-05).

While at least one link is registered, the group still exists, and a sender keeps it. A REG_NGP on another link is then no reason for a new group. When all links are dead, a sender sends REG2 with the group ID that it has (rule REG-18). A REG3 means that the group still exists, and a REG_NGP that it is gone. The sender then sends REG1 (rule REG-06), and all its links join the new group.

If nothing answers the REG2, the sender knows neither whether the path works nor whether the group exists. It sends REG2 again on its links, within rule ERR-03, and waits for REG3 or REG_NGP. Until then it normally sends no SRT datagrams (rules REG-12 and DATA-01). If it follows rule REG-19, it sends REG1 only on a link where REG_NGP has come back. Each REG1 that the receiver accepts can create a group, so one at a time is enough. If the old address of a link is still registered in another group, a REG2 can go unanswered, see Table 2. A new socket avoids this.

A REG3 carries no group ID. A REG3 that was sent for the old group and arrives late looks like one for the new group. A sender that opens a new socket for each link when it creates a new group cannot mix them up.

A new group does not bring the old SRT session back by itself. The SRT endpoint sees a new peer address, so the SRT caller may have to connect again.

## 13. Operation

### 13.1. Start of a receiver

A receiver can be started before its SRT endpoint, and some receivers wait for the endpoint for a short time before they open their port. A sender that follows rule REG-19 therefore repeats its probe, within rule ERR-03, until the receiver answers.

### 13.2. Addresses and ports

There is no assigned port. Many receivers listen on UDP port 5000 by default. IANA lists this number for another service.

SRTLA2 works over IPv4 and IPv6. The packets are the same. One group can hold links of both families. A program can support only one of them.

### 13.3. URI

Programs that take a Uniform Resource Identifier (URI) [RFC3986] use this form:

```text
srtla://HOST:PORT?NAME=VALUE&NAME=VALUE
```

Figure 11: Form of a URI

HOST and PORT are the address of the receiver. The part after `?`, the query, holds options for the SRT caller. Nothing in the URI goes into an SRTLA2 packet. The names of the options are those of the SRT tools [SRTURI]. A typical URI looks like this:

```text
srtla://live.example:5000?streamid=STREAMKEY
```

Figure 12: URI with a stream key

What services call a stream key is the stream ID of SRT. SRT carries it in its own handshake, and the SRT endpoint checks it. An SRTLA2 receiver does not need it.

Senders that know both schemes read `srt://` as SRT without SRTLA2. Neither scheme is registered.

#### 13.3.1. Reading a URI

The query is split first and decoded afterwards, as Section 2.4 of [RFC3986] describes it for URIs in general. It is split at each `&`, and each part at its first `=`. Then each name and each value is decoded once. So `%26` in a value stays part of the value.

A sender that takes a URI SHOULD use port 5000 if the URI names no port (URI-01). Some programs refuse such a URI, so it is best to write the port in every URI.

A sender SHOULD ignore an option in the query whose name it does not know (URI-02). One URI can then serve several programs.

A sender SHOULD ignore a path in the URI and not use it, for example as the stream key (URI-03). Programs that do so and programs that ignore the path would send different stream keys for the same URI.

A sender SHOULD tell the user the name, but not the value, of each option that it ignores, and that it ignores a path (URI-04). A value can be secret, and so can the text of a path. Without a notice, a mistyped name goes unseen.

A sender SHOULD NOT start an unencrypted stream if the URI has an option `passphrase` (URI-05). The user would believe that the stream is encrypted.

#### 13.3.2. Writing a URI

A value that consists of letters, digits, `-`, `.`, `_` and `~` can stand as it is. Other characters can be written as described in Section 2.1 of [RFC3986]: `%25` for the percent sign, `%26` for `&`, `%23` for `#`, `%2B` for `+` and `%20` for a space. Some programs turn a plain `+` into a space and others leave it, so `%20` and `%2B` are the safe forms. Some programs do not decode a value at all. A stream key of letters, digits, `-`, `.` and `_` is therefore the safest choice. Appendix B of [SRT] recommends a form of the stream ID that starts with `#!::`. In a URI this is `%23!::`.

An IPv6 address stands in square brackets, for example `srtla://[2001:db8::10]:5000`. An SRTLA2 URI has no user name and no password before the host. What a program does with an option that appears twice is open.

### 13.4. Datagram size

SRTLA2 adds no framing to SRT datagrams and does not split them. A program MUST be able to pass on SRT datagrams of up to 1472 bytes over IPv4 and up to 1452 bytes over IPv6 in full (OPS-02). These sizes fill an IP packet of 1500 bytes. If the links or the SRT endpoint use both versions, the smaller size is enough. The rule concerns the buffers of the program. A path can carry less. What a program does with a longer datagram is open. All sizes here are UDP payload.

The smallest link limits the size, since a packet can go over any link. Every IPv6 link can carry an IP packet of 1280 bytes [RFC8200]. Without extension headers this leaves 1232 bytes of UDP payload. A mobile link or a tunnel may carry less than 1500 bytes per packet. [RFC8899] describes how to find the size of a path.

### 13.5. NAT and KEEPALIVE

Section 3.5 of [RFC8085] recommends that an application which needs keepalive messages for middleboxes sends them at most once every 15 seconds. KEEPALIVE in SRTLA2 runs about once per second and departs from this, because it also finds dead links. With only a few links the extra traffic is small.

[RFC4787] requires a NAT to keep a UDP entry for at least two minutes. Shorter times are allowed for a destination port from 0 to 1023, where they are made for the application registered for that port. [RFC8085] notes that many devices use less time.

## 14. Other Ways to Use Several Paths

This section is informative.

- **Link aggregation in layer 2:** [LAG] joins parallel point-to-point links so that they look like one link. Both ends of the links must take part. Two modems of different operators do not end at the same device, so this does not fit.
- **Multipath TCP:** [RFC8684] uses several paths for one TCP connection. TCP delivers every byte in order, so a lost packet delays all later ones. Live video often prefers to skip data that is too late.
- **Multipath QUIC:** [RFC10069] lets one QUIC connection use several paths. Like SRTLA2, it leaves the choice of path to the implementation.
- **SRT socket groups:** [SRTGROUPS] describes groups inside SRT. Broadcast sends every packet over all links. Backup uses one link until it fails or becomes unstable. The document describes balancing, which would add up the capacity of the links, as under development (SRT 1.5.7).
- **RIST:** [RIST] has optional support for splitting one stream over several channels, or sending it over all of them. It is a different protocol from SRT.

SRTLA2 needs no change in SRT, in the operating system or in the network. The SRT caller and listener see an ordinary UDP peer.

## 15. Security Considerations

This section looks at two kinds of attackers, in the sense of [RFC3552]. One can read, change, hold back and repeat the packets of one or more links. The other can only send packets, also with forged source addresses.

SRTLA2 itself stops neither of them. An attacker on a link can read all SRTLA2 packets, drop or delay traffic, forge ACK and KEEPALIVE, and use a group ID that it has read. A repeated REG2 from another address adds a link as long as the group exists. An attacker on all links can stop the stream. An attacker who can only send has to guess the group ID or a link address, or can fill the group table.

The security of SRT, of the hosts and of the path between a receiver and its SRT endpoint is not covered here.

SRTLA2 has no authentication and no encryption. SRT can encrypt the payload of its data packets. SRT headers, SRT control packets and all SRTLA2 packets stay readable.

### 15.1. Group ID

Whoever knows the group ID can add a link to the group. The group ID travels in clear text in each REG2 that adds a link, so anyone who can read one link can try this, within the limits of the receiver. The new link gets a copy of each SRT ACK. It can also receive other return traffic from receivers that use the last-used link.

An attacker who cannot read a link has to guess the group ID. How hard this is depends on the random sources of both sides [RFC4086]. A program MUST NOT write the group ID to a log in readable form (SEC-01). A receiver SHOULD compare the group ID in constant time (SEC-02), so that the time of the answer does not show how many bytes were right. The rule concerns the whole search for the group, and a hash table alone does not promise this. It is only a recommendation, because 128 random bytes cannot be guessed and the differences in time are small compared with those of a mobile network.

### 15.2. Secrets in a URI

A URI can contain a stream key and a passphrase. Whoever has the stream key can send a stream in the place of the user. Such a URI needs the same care as a password, also in logs, on a screen that viewers see, and in settings that users share.

SRTLA2 does not hide the stream key. SRT sends the stream ID in its handshake without encryption, so anyone who can read a link that carries the handshake can read it.

### 15.3. Injected packets

The receiver handles a datagram with the source address and port of a link as a packet of that link. An attacker who can forge this address can insert SRT packets, KEEPALIVE and, with the group ID, REG2. SRT encryption does not protect SRT control packets.

A sender that does not look at the source address takes the same packets from anyone who knows its port. A sender SHOULD accept packets only from the address of the receiver (SEC-03). A sender whose receiver answers from another address, for example a host with several IP addresses, cannot do this.

### 15.4. Exhaustion

REG1 makes the receiver store state before it knows that the source address is real. A receiver can limit the number of groups. An attacker who fills the table blocks new senders until a place is free. A limit for each IP address also hits senders that share one address behind a NAT.

A receiver SHOULD limit how many groups it keeps that have not carried an SRT data packet (SEC-04). A limit on all groups does this too. A receiver that only known senders can reach can do without a limit.

### 15.5. Amplification

A datagram from an unknown address gets no answer unless it is a REG1 or REG2 of 258 bytes (rule ERR-01). A datagram with a forged source address still makes the receiver send to the forged address, and a REG1 makes it store a group. A receiver MUST limit, for each source IP address, how many REG1 and REG2 it handles in a given time (SEC-06). It can drop the others without an answer. A REG1 or REG2 that it answers counts toward the limit, also when the answer is REG_ERR. Without such a limit, a stream of datagrams with a forged source address makes the receiver send a stream of answers to that address. A receiver needs to answer a REG1 or REG2 only within this limit. A REG1 that it drops creates no group. How many it lets through is up to the receiver. The limit needs to leave room for a sender that registers 8 links from one IP address (rule REG-17), and for several senders behind one NAT, see Section 15.4.

A receiver SHOULD NOT send an answer that is longer than the packet it answers (SEC-07). This holds for the answers to REG1, REG2 and KEEPALIVE, padding included. An ACK and the SRT datagrams from the SRT endpoint are not answers in this sense, and neither is a KEEPALIVE that a receiver sends on its own. A receiver that follows this rule sends no answer with more bytes of UDP payload than the datagram that caused it.

One SRT ACK from the endpoint is copied to all links. An attacker who knows a group ID could register a forged address and send this traffic there. A receiver MUST limit the number of links in a group (SEC-05).

## 16. Privacy Considerations

The group ID is the same in the REG2 packets of all links. An observer of two networks who sees them can tell that the links belong to one sender. [RFC6973] calls this correlation. SRT headers make it likely too: during a session, the destination SRT socket ID is the same on all links in one direction, and a packet that is sent again on another link has the same sequence number there.

A receiver sees the address of each link. The addresses show which networks the sender uses, and roughly where it is. The 38-byte KEEPALIVE also contains the window, round-trip time and bitrate of each link, in clear text.

## 17. IANA Considerations

This document has no IANA actions.

On 2 December 2026 the IANA registries listed neither a port or service name [RFC6335] nor a URI scheme [RFC7595] called `srt` or `srtla`. UDP port 5000 is assigned to another service.

## 18. References

### 18.1. Normative References

- [RFC0768] Postel, J., "*User Datagram Protocol*", STD 6, RFC 768, DOI 10.17487/RFC768, August 1980, <https://www.rfc-editor.org/rfc/rfc768>.
- [RFC2119] Bradner, S., "*Key words for use in RFCs to Indicate Requirement Levels*", BCP 14, RFC 2119, DOI 10.17487/RFC2119, March 1997, <https://www.rfc-editor.org/rfc/rfc2119>.
- [RFC3986] Berners-Lee, T., Fielding, R., and L. Masinter, "*Uniform Resource Identifier (URI): Generic Syntax*", STD 66, RFC 3986, DOI 10.17487/RFC3986, January 2005, <https://www.rfc-editor.org/rfc/rfc3986>.
- [RFC8174] Leiba, B., "*Ambiguity of Uppercase vs Lowercase in RFC 2119 Key Words*", BCP 14, RFC 8174, DOI 10.17487/RFC8174, May 2017, <https://www.rfc-editor.org/rfc/rfc8174>.

### 18.2. Informative References

- [BELABOX] BELABOX, "*srtla: SRT transport proxy with link aggregation*", 2026, <https://github.com/BELABOX/srtla>.
- [IMPL] IRL Commons, "*SRTLA2 Implementations*", December 2026, <https://srtla2.irlcommons.org/implementations>.
- [LAG] IEEE, "*IEEE Standard for Local and Metropolitan Area Networks--Link Aggregation*", IEEE Std 802.1AX-2020, 2020, <https://1.ieee802.org/tsn/802-1ax-rev/>.
- [RFC3552] Rescorla, E. and B. Korver, "*Guidelines for Writing RFC Text on Security Considerations*", BCP 72, RFC 3552, DOI 10.17487/RFC3552, July 2003, <https://www.rfc-editor.org/rfc/rfc3552>.
- [RFC4086] Eastlake 3rd, D., Schiller, J., and S. Crocker, "*Randomness Requirements for Security*", BCP 106, RFC 4086, DOI 10.17487/RFC4086, June 2005, <https://www.rfc-editor.org/rfc/rfc4086>.
- [RFC4787] Audet, F., Ed. and C. Jennings, "*Network Address Translation (NAT) Behavioral Requirements for Unicast UDP*", BCP 127, RFC 4787, DOI 10.17487/RFC4787, January 2007, <https://www.rfc-editor.org/rfc/rfc4787>.
- [RFC6335] Cotton, M., Eggert, L., Touch, J., Westerlund, M., and S. Cheshire, "*Internet Assigned Numbers Authority (IANA) Procedures for the Management of the Service Name and Transport Protocol Port Number Registry*", BCP 165, RFC 6335, DOI 10.17487/RFC6335, August 2011, <https://www.rfc-editor.org/rfc/rfc6335>.
- [RFC6709] Carpenter, B., Aboba, B., Ed., and S. Cheshire, "*Design Considerations for Protocol Extensions*", RFC 6709, DOI 10.17487/RFC6709, September 2012, <https://www.rfc-editor.org/rfc/rfc6709>.
- [RFC6973] Cooper, A., Tschofenig, H., Aboba, B., Peterson, J., Morris, J., Hansen, M., and R. Smith, "*Privacy Considerations for Internet Protocols*", RFC 6973, DOI 10.17487/RFC6973, July 2013, <https://www.rfc-editor.org/rfc/rfc6973>.
- [RFC7595] Thaler, D., Ed., Hansen, T., and T. Hardie, "*Guidelines and Registration Procedures for URI Schemes*", BCP 35, RFC 7595, DOI 10.17487/RFC7595, June 2015, <https://www.rfc-editor.org/rfc/rfc7595>.
- [RFC8085] Eggert, L., Fairhurst, G., and G. Shepherd, "*UDP Usage Guidelines*", BCP 145, RFC 8085, DOI 10.17487/RFC8085, March 2017, <https://www.rfc-editor.org/rfc/rfc8085>.
- [RFC8200] Deering, S. and R. Hinden, "*Internet Protocol, Version 6 (IPv6) Specification*", STD 86, RFC 8200, DOI 10.17487/RFC8200, July 2017, <https://www.rfc-editor.org/rfc/rfc8200>.
- [RFC8684] Ford, A., Raiciu, C., Handley, M., Bonaventure, O., and C. Paasch, "*TCP Extensions for Multipath Operation with Multiple Addresses*", RFC 8684, DOI 10.17487/RFC8684, March 2020, <https://www.rfc-editor.org/rfc/rfc8684>.
- [RFC8899] Fairhurst, G., Jones, T., Tüxen, M., Rüngeler, I., and T. Völker, "*Packetization Layer Path MTU Discovery for Datagram Transports*", RFC 8899, DOI 10.17487/RFC8899, September 2020, <https://www.rfc-editor.org/rfc/rfc8899>.
- [RFC9170] Thomson, M. and T. Pauly, "*Long-Term Viability of Protocol Extension Mechanisms*", RFC 9170, DOI 10.17487/RFC9170, December 2021, <https://www.rfc-editor.org/rfc/rfc9170>.
- [RFC10069] Liu, Y., Ed., Ma, Y., De Coninck, Q., Ed., Bonaventure, O., Huitema, C., and M. Kühlewind, Ed., "*Managing Multiple Paths for a QUIC Connection*", RFC 10069, DOI 10.17487/RFC10069, November 2026, <https://www.rfc-editor.org/rfc/rfc10069>.
- [RIST] Video Services Forum, "*Reliable Internet Stream Transport (RIST) Protocol Specification - Simple Profile*", VSF TR-06-1:2020, June 2020, <https://static.vsf.tv/download/technical_recommendations/VSF_TR-06-1_2020_06_25.pdf>.
- [SRT] Sharabayko, M., Sharabayko, M., Dube, J., Kim, J., and J. Kim, "*The SRT Protocol*", Work in Progress, Internet-Draft, draft-sharabayko-srt-01, 7 September 2021, <https://datatracker.ietf.org/doc/html/draft-sharabayko-srt-01>.
- [SRTGROUPS] Haivision, "*SRT Socket Groups*", August 2026, <https://github.com/Haivision/srt/blob/v1.5.7/docs/features/socket-groups.md>.
- [SRTOPTIONS] Haivision, "*SRT API Socket Options*", August 2026, <https://github.com/Haivision/srt/blob/v1.5.7/docs/API/API-socket-options.md>.
- [SRTURI] Haivision, "*srt-live-transmit*", August 2026, <https://github.com/Haivision/srt/blob/v1.5.7/docs/apps/srt-live-transmit.md>.

## Appendix A. Rules Without an Outside Test

A test that sees only packets cannot tell whether a program follows these rules. Checking them means reading the source code.

- **ACK-04:** It concerns the bookkeeping of the sender. Packets show only its effect on link selection.
- **REG-04, REG-13:** Packets do not show which random source was used.
- **EXT-01, EXT-03:** They concern how a program uses a value. A receiver returns a KEEPALIVE in the same way whether it uses the statistics or not.
- **SEC-01, SEC-02:** They concern log files and the time of a comparison inside the receiver.
- **SEC-06:** The numbers of the limit are up to the receiver. A receiver with a high limit looks the same as one without a limit.
- **URI-04:** It concerns what a program shows to its user.

## Appendix B. Open Points

This document leaves the following choices to the programs on purpose. Programs differ there, and still work together.

- **REG_NGP outside rule REG-06:** What a sender does with it, see Section 12.1.
- **Activity of a link:** Packets other than SRT datagrams and KEEPALIVE can count or not count (rules TMO-01 and TMO-05).
- **REG1 or REG2 of a wrong length:** A receiver can drop it or treat it like another datagram of the link (rules FMT-01, FMT-02 and FMT-08).
- **REG_ERR at a sender:** A sender can log it, wait, stop or ignore it. The only rule here is FMT-03: padding makes no difference for registration and for whether a link is alive.
- **Short ACK:** A receiver can send an ACK with fewer than 10 entries (rule ACK-02).
- **REG2 from an address that sent REG1 for another group:** A receiver can answer REG_ERR or REG3, see Section 5.3.
- **ACK with a length that is not a multiple of 4:** A sender can ignore it or read the complete entries.
- **Late REG2 answers:** A sender can take a late answer of its current attempt (rules REG-02 and REG-15). This works only if it then uses that group on all its links. A receiver can refuse a link that is still registered in the old group, see Section 5.3.
- **REG_NAK:** What a sender does with one, see Table 1.
- **Life of a group after its last link:** Any time, down to zero. Rules TMO-04 and TMO-06 cover only a pending group.
- **Option that appears twice in a URI:** A sender can use the first value, use the last one, or refuse the URI.
- **Second REG1 before the link is registered:** A receiver can refuse it, send the same REG2 again if the Sender ID is the same, or create a second group, see Section 5.3.
- **SRT NAK from the endpoint:** A receiver can send it on all registered links, on some of them, or on one, see Section 6.
- **SRT endpoint is lost:** A receiver can remove the group or keep it, see Section 6.1.
- **Datagrams that are longer than rule OPS-02 covers:** A program can pass them on, cut them off or drop them, see Section 13.4.
- **Link selection:** Any method, see Section 10.

## Appendix C. Test Packets

Offsets and bytes are in hexadecimal. Numbers in the packets, in network byte order:

- **Time stamp:** 1700000000000 ms.
- **keepalive-extended:** Connection ID 7, Window 20000, In Flight 12, RTT 45 ms, NAK Count 3, Bitrate 625000 bytes per second.
- **ack-10, ack-1:** Sequence numbers from 305419896 (0x12345678) on, each one higher.
- **reg1, reg2:** The Sender ID is 0x00 to 0x7f. The Receiver ID in reg2 is 0x80 to 0xff. Both are made up for this appendix. Rules REG-04 and REG-13 cover how real ones are made.
- **keepalive-bare-padded, keepalive-timestamp-padded:** Padded with zero bytes up to 32 bytes, as some receivers answer (rule FMT-03). The first one can also be read as a time stamp of zero, see rule EXT-03.
- **reg3-padded:** A REG3 with zero bytes up to 32 bytes.

```text
0000  90 00
```

Figure 13: Test packet keepalive-bare, 2 bytes

```text
0000  90 00 00 00 01 8b cf e5 68 00
```

Figure 14: Test packet keepalive-timestamp, 10 bytes

```text
0000  90 00 00 00 01 8b cf e5 68 00 c0 1f 00 01 00 00
0010  00 07 00 00 4e 20 00 00 00 0c 00 00 00 2d 00 00
0020  00 03 00 09 89 68
```

Figure 15: Test packet keepalive-extended, 38 bytes

```text
0000  90 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
0010  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
```

Figure 16: Test packet keepalive-bare-padded, 32 bytes

```text
0000  90 00 00 00 01 8b cf e5 68 00 00 00 00 00 00 00
0010  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
```

Figure 17: Test packet keepalive-timestamp-padded, 32 bytes

```text
0000  91 00 00 00 12 34 56 78 12 34 56 79 12 34 56 7a
0010  12 34 56 7b 12 34 56 7c 12 34 56 7d 12 34 56 7e
0020  12 34 56 7f 12 34 56 80 12 34 56 81
```

Figure 18: Test packet ack-10, 44 bytes

```text
0000  91 00 00 00 12 34 56 78
```

Figure 19: Test packet ack-1, 8 bytes

```text
0000  92 00 00 01 02 03 04 05 06 07 08 09 0a 0b 0c 0d
0010  0e 0f 10 11 12 13 14 15 16 17 18 19 1a 1b 1c 1d
0020  1e 1f 20 21 22 23 24 25 26 27 28 29 2a 2b 2c 2d
0030  2e 2f 30 31 32 33 34 35 36 37 38 39 3a 3b 3c 3d
0040  3e 3f 40 41 42 43 44 45 46 47 48 49 4a 4b 4c 4d
0050  4e 4f 50 51 52 53 54 55 56 57 58 59 5a 5b 5c 5d
0060  5e 5f 60 61 62 63 64 65 66 67 68 69 6a 6b 6c 6d
0070  6e 6f 70 71 72 73 74 75 76 77 78 79 7a 7b 7c 7d
0080  7e 7f 00 00 00 00 00 00 00 00 00 00 00 00 00 00
0090  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00a0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00b0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00c0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00d0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00e0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
00f0  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
0100  00 00
```

Figure 20: Test packet reg1, 258 bytes

```text
0000  92 01 00 01 02 03 04 05 06 07 08 09 0a 0b 0c 0d
0010  0e 0f 10 11 12 13 14 15 16 17 18 19 1a 1b 1c 1d
0020  1e 1f 20 21 22 23 24 25 26 27 28 29 2a 2b 2c 2d
0030  2e 2f 30 31 32 33 34 35 36 37 38 39 3a 3b 3c 3d
0040  3e 3f 40 41 42 43 44 45 46 47 48 49 4a 4b 4c 4d
0050  4e 4f 50 51 52 53 54 55 56 57 58 59 5a 5b 5c 5d
0060  5e 5f 60 61 62 63 64 65 66 67 68 69 6a 6b 6c 6d
0070  6e 6f 70 71 72 73 74 75 76 77 78 79 7a 7b 7c 7d
0080  7e 7f 80 81 82 83 84 85 86 87 88 89 8a 8b 8c 8d
0090  8e 8f 90 91 92 93 94 95 96 97 98 99 9a 9b 9c 9d
00a0  9e 9f a0 a1 a2 a3 a4 a5 a6 a7 a8 a9 aa ab ac ad
00b0  ae af b0 b1 b2 b3 b4 b5 b6 b7 b8 b9 ba bb bc bd
00c0  be bf c0 c1 c2 c3 c4 c5 c6 c7 c8 c9 ca cb cc cd
00d0  ce cf d0 d1 d2 d3 d4 d5 d6 d7 d8 d9 da db dc dd
00e0  de df e0 e1 e2 e3 e4 e5 e6 e7 e8 e9 ea eb ec ed
00f0  ee ef f0 f1 f2 f3 f4 f5 f6 f7 f8 f9 fa fb fc fd
0100  fe ff
```

Figure 21: Test packet reg2, 258 bytes

```text
0000  92 02
```

Figure 22: Test packet reg3, 2 bytes

```text
0000  92 02 00 00 00 00 00 00 00 00 00 00 00 00 00 00
0010  00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
```

Figure 23: Test packet reg3-padded, 32 bytes

```text
0000  92 10
```

Figure 24: Test packet reg-err, 2 bytes

```text
0000  92 11
```

Figure 25: Test packet reg-ngp, 2 bytes

## Appendix D. Rule Index

| ID | Level | For | Section | Outside test |
| --- | --- | --- | --- | --- |
| ACK-01 | MUST | receiver | SRTLA ACK | yes |
| ACK-02 | MUST | receiver | SRTLA ACK | yes |
| ACK-04 | SHOULD NOT | sender | SRTLA ACK | no |
| ACK-05 | MUST | receiver | SRTLA ACK | yes |
| ACK-06 | SHOULD | receiver | SRTLA ACK | yes |
| ACK-07 | SHOULD | receiver | SRTLA ACK | yes |
| DATA-01 | SHOULD | sender | Data Transfer | yes |
| DATA-02 | MUST | receiver | Data Transfer | yes |
| DATA-03 | MUST | receiver | Data Transfer | yes |
| DATA-04 | MUST | sender | Data Transfer | yes |
| DATA-05 | MUST NOT | sender | Data Transfer | yes |
| DATA-06 | SHOULD NOT | receiver | Data Transfer | yes |
| DATA-07 | SHOULD NOT | sender | Data Transfer | yes |
| ERR-01 | MUST NOT | receiver | Errors and Unknown Packets | yes |
| ERR-02 | SHOULD | receiver | Errors and Unknown Packets | yes |
| ERR-03 | SHOULD | sender | Errors and Unknown Packets | yes |
| EXT-01 | MUST | receiver | KEEPALIVE with link statistics | no |
| EXT-03 | SHOULD NOT | sender | KEEPALIVE from the receiver | no |
| EXT-04 | MUST NOT | both | Adding an extension | yes |
| FMT-01 | MUST NOT | receiver | REG1 | yes |
| FMT-02 | MUST NOT | receiver | REG2 | yes |
| FMT-03 | MUST | sender | Classification | yes |
| FMT-04 | MUST NOT | receiver | Classification | yes |
| FMT-05 | MUST | receiver | ACK | yes |
| FMT-06 | MUST NOT | receiver | ACK | yes |
| FMT-07 | MUST NOT | receiver | KEEPALIVE | yes |
| FMT-08 | SHOULD NOT | receiver | REG2 | yes |
| KA-01 | MUST NOT | sender | Keepalive | yes |
| KA-02 | MUST | receiver | Keepalive | yes |
| KA-03 | SHOULD | receiver | Keepalive | yes |
| KA-04 | MUST | sender | Keepalive | yes |
| KA-05 | SHOULD | sender | Keepalive | yes |
| KA-06 | SHOULD | sender | Keepalive | yes |
| OPS-02 | MUST | both | Datagram size | yes |
| REG-01 | MUST | sender | REG1 | yes |
| REG-02 | MUST | sender | Creating a group | yes |
| REG-03 | MUST | sender | Creating a group | yes |
| REG-04 | SHOULD | sender | Creating a group | no |
| REG-05 | MUST | receiver | Probing | yes |
| REG-06 | SHOULD | sender | Probing | yes |
| REG-07 | MUST | receiver | Receiver answers | yes |
| REG-08 | MUST | receiver | Receiver answers | yes |
| REG-09 | SHOULD | receiver | Receiver answers | yes |
| REG-10 | SHOULD | receiver | Receiver answers | yes |
| REG-11 | MUST NOT | sender | Receiver answers | yes |
| REG-12 | SHOULD | sender | Addresses and NAT | yes |
| REG-13 | SHOULD | receiver | Creating a group | no |
| REG-14 | SHOULD | sender | Creating a group | yes |
| REG-15 | SHOULD | sender | Creating a group | yes |
| REG-16 | MUST | receiver | Creating a group | yes |
| REG-17 | SHOULD | receiver | Receiver answers | yes |
| REG-18 | SHOULD | sender | Probing | yes |
| REG-19 | SHOULD NOT | sender | Probing | yes |
| SEC-01 | MUST NOT | both | Group ID | no |
| SEC-02 | SHOULD | receiver | Group ID | no |
| SEC-03 | SHOULD | sender | Injected packets | yes |
| SEC-04 | SHOULD | receiver | Exhaustion | yes |
| SEC-05 | MUST | receiver | Amplification | yes |
| SEC-06 | MUST | receiver | Amplification | no |
| SEC-07 | SHOULD NOT | receiver | Amplification | yes |
| TMO-01 | MUST NOT | receiver | Timers and limits | yes |
| TMO-03 | MUST NOT | receiver | Timers and limits | yes |
| TMO-04 | MUST NOT | receiver | Timers and limits | yes |
| TMO-05 | SHOULD NOT | receiver | Timers and limits | yes |
| TMO-06 | SHOULD NOT | receiver | Timers and limits | yes |
| TMO-07 | SHOULD | receiver | Timers and limits | yes |
| URI-01 | SHOULD | sender | Reading a URI | yes |
| URI-02 | SHOULD | sender | Reading a URI | yes |
| URI-03 | SHOULD | sender | Reading a URI | yes |
| URI-04 | SHOULD | sender | Reading a URI | no |
| URI-05 | SHOULD NOT | sender | Reading a URI | yes |

Table 5: All rules

## Author's Address

Paul Golmann (pjeweb)  
IRL Commons
