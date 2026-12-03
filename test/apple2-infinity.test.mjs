import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Apple2Infinity,PagedMemory,IO_BASE,STATUS} from '../apple2-infinity/core.mjs';

test('software-only 6502 launches CM5 calculation through the slot 7 FPGA registers',()=>{
 const m=new Apple2Infinity(),result=m.demo();
 assert.equal(IO_BASE,0xc0f0);assert.equal(result.halted,true);assert.equal(result.result,16);
 assert.equal(m.bus.read(0xc0f8),16);assert.equal(m.bus.read(0xc0f1),STATUS.DONE);assert.equal(m.cm5.jobs,1);
 assert.ok(m.bus.cycles>0);assert.equal(m.bus.read(0x0400),16);
});
test('FPGA coprocessor handles 16-bit multiplication and IRQ acknowledgement',()=>{
 const m=new Apple2Infinity();m.bus.write(0xc0f3,1);
 [0x34,0x12,2,0].forEach((v,i)=>m.bus.write(0xc0f4+i,v));m.bus.write(0xc0f0,2);
 assert.equal(m.bus.read(0xc0f1),STATUS.BUSY);for(let i=0;i<3;i++)m.bus.tick();
 assert.equal(m.bus.read(0xc0f1),STATUS.DONE);assert.equal(m.fpga.irq,true);
 assert.equal(m.bus.read(0xc0f8)|(m.bus.read(0xc0f9)<<8),0x2468);
 m.bus.write(0xc0f1,STATUS.DONE);assert.equal(m.fpga.irq,false);
});
test('ADC and DAC are simulated, deterministic and clamped',()=>{
 const m=new Apple2Infinity();m.sensors.setInput(2,2048);m.bus.write(0xc0f4,2);m.bus.write(0xc0f0,3);
 for(let i=0;i<3;i++)m.bus.tick();assert.equal(m.bus.read(0xc0f8)|(m.bus.read(0xc0f9)<<8),1023);
 m.bus.write(0xc0f2,200);assert.equal(m.sensors.dac,200);
});
test('DMA transfers safely between Apple RAM and virtual FPGA SDRAM',()=>{
 const m=new Apple2Infinity();m.bus.load(0x0800,[1,2,3,4]);
 assert.equal(m.fpga.dma(m.bus,0x0800,0x1000,4),4);assert.deepEqual([...m.fpga.ram.readBlock(0x1000,4)],[1,2,3,4]);
 m.fpga.ram.write(0x1000,42);m.fpga.dma(m.bus,0x0800,0x1000,4,'to-apple');assert.equal(m.bus.read(0x0800),42);
 assert.throws(()=>m.fpga.dma(m.bus,0xbfff,0x1000,2),RangeError);
});
test('logical multi-gigabyte CM5 memory is sparse, with bounded access',()=>{
 const m=new PagedMemory(8*1024**3);assert.equal(m.physicalBytes,0);
 m.write(8*1024**3-1,219);assert.equal(m.read(8*1024**3-1),219);assert.equal(m.physicalBytes,4096);
 assert.throws(()=>m.read(8*1024**3),RangeError);
});
test('FPGA can reconfigure deterministic digital logic',()=>{
 const m=new Apple2Infinity();assert.equal(m.fpga.logic(0xf0,0xaa),0x5a);
 m.fpga.configureGate('AND');assert.equal(m.fpga.logic(0xf0,0xaa),0xa0);
 assert.throws(()=>m.fpga.configureGate('GPU'));
});
test('Apple II 40-column interleaved text buffer and keyboard work',()=>{
 const m=new Apple2Infinity();m.bus.video.put(9,0,'INFINITY');assert.ok(m.bus.video.frame().split('\n')[9].startsWith('INFINITY'));
 m.bus.key('A');assert.equal(m.bus.read(0xc000),0xc1);assert.equal(m.bus.read(0xc010),0xc1);assert.equal(m.bus.read(0xc000),0x41);
});
test('CM5 network stays offline and the 6502 refuses unknown instructions',()=>{
 const m=new Apple2Infinity();assert.equal(m.cm5.enqueueNetwork('hello'),1);assert.equal(m.cm5.networkLog[0].mode,'offline');
 m.bus.load(0x800,[0x02]);assert.throws(()=>m.cpu.step(),/Unimplemented/);
});

test('6502 supports documented NMOS instruction table and indexed zero-page wrapping',()=>{
 const m=new Apple2Infinity();
 assert.equal(m.cpu.legalOpcodes.length,151);
 m.bus.load(0x800,[0xa2,1,0xa9,0x7f,0x95,0xff,0xb5,0xff,0x8d,0x00,0x04,0x00]);
 assert.equal(m.cpu.run(50,{stopOnBrk:true}).halted,true);
 assert.equal(m.bus.read(0x00),0x7f);
 assert.equal(m.bus.read(0x400),0x7f);
});

test('6502 indirect indexed addressing wraps zero page and accounts for read page crossings',()=>{
 const m=new Apple2Infinity();
 m.bus.write(0x00ff,0xff);m.bus.write(0x0000,0x02);m.bus.write(0x0300,0x44);
 m.bus.load(0x800,[0xa0,1,0xb1,0xff,0x00]);
 m.cpu.run(10,{stopOnBrk:true});
 assert.equal(m.cpu.a,0x44);
 assert.equal(m.bus.cycles,2+6+7); // LDY=2, LDA (zp),Y 5+1, BRK=7
});

test('6502 arithmetic sets binary overflow and negative flags and decimal carry',()=>{
 const m=new Apple2Infinity();
 m.bus.load(0x800,[0x18,0xa9,0x7f,0x69,0x01,0x38,0xe9,0x01,0xf8,0x18,0xa9,0x45,0x69,0x55,0x00]);
 const cpu=m.cpu;
 cpu.step();cpu.step();cpu.step();
 assert.equal(cpu.a,0x80);assert.ok(cpu.p&0x40,'signed overflow');assert.ok(cpu.p&0x80,'negative');
 cpu.step();cpu.step();assert.equal(cpu.a,0x7f);
 cpu.step();cpu.step();cpu.step();cpu.step();
 assert.equal(cpu.a,0x00);assert.ok(cpu.p&1,'decimal carry');
});

test('NMOS decimal ADC corrects valid BCD sums and preserves decimal N/V/Z behavior',()=>{
 const m=new Apple2Infinity(),cpu=m.cpu;
 m.bus.load(0x800,[0xf8,0x38,0xa9,0x79,0x69,0x00,0x30,0x01,0xea,0x70,0x01,0xea]);
 for(let i=0;i<4;i++)cpu.step();
 assert.equal(cpu.a,0x80);
 assert.ok(cpu.p&0x80,'N reflects the low-digit-corrected intermediate');
 assert.ok(cpu.p&0x40,'V reflects the low-digit-corrected intermediate');
 assert.equal(cpu.p&0x02,0,'Z reflects the binary sum');
 cpu.step();assert.equal(cpu.pc,0x809,'BMI observes decimal N');
 cpu.step();assert.equal(cpu.pc,0x80c,'BVS observes decimal V');

 cpu.a=0x90;cpu.setFlag(1,false);cpu.adc(0x01);
 assert.equal(cpu.a,0x91,'valid $91 must not receive the $60 correction');
 assert.ok(cpu.p&0x80);assert.equal(cpu.p&0x40,0);
 cpu.a=0x99;cpu.setFlag(1,false);cpu.adc(0x01);
 assert.equal(cpu.a,0x00);assert.ok(cpu.p&1,'decimal carry');
 assert.equal(cpu.p&0x02,0,'decimal zero does not replace binary Z');
});

test('6502 pushes BRK return address, uses IRQ vector, and RTI restores program',()=>{
 const m=new Apple2Infinity();
 m.bus.loadROM(0xfffe,[0x00,0x09]);
 m.bus.load(0x800,[0x00,0xea,0xa9,0x42,0xea]);
 m.bus.load(0x900,[0x40]); // RTI
 m.cpu.step();assert.equal(m.cpu.pc,0x900);assert.equal(m.cpu.sp,0xfa);
 assert.equal(m.bus.read(0x1fc),0x02);assert.equal(m.bus.read(0x1fd),0x08);
 assert.ok(m.bus.read(0x1fb)&0x10,'BRK pushes the B bit');
 m.cpu.step();assert.equal(m.cpu.pc,0x802);
 m.cpu.step();assert.equal(m.cpu.a,0x42);
});

test('6502 stack, subroutine, shifts and indirect JMP wrap behave as NMOS',()=>{
 const m=new Apple2Infinity();
 m.bus.write(0x12ff,0x34);m.bus.write(0x1200,0x12);
 m.bus.load(0x800,[0x20,0x10,0x08,0x6c,0xff,0x12]);
 m.bus.load(0x810,[0xa9,0x81,0x0a,0x48,0x68,0x60]);
 m.cpu.step();assert.equal(m.cpu.pc,0x810);
 for(let i=0;i<5;i++)m.cpu.step();
 assert.equal(m.cpu.a,0x02);assert.ok(m.cpu.p&1,'carry after ASL');
 m.cpu.step();assert.equal(m.cpu.pc,0x1234);
});

test('6502 IRQ respects interrupt disable and independent NMI always vectors',()=>{
 const m=new Apple2Infinity();
 m.bus.loadROM(0xfffa,[0x00,0x09,0x00,0x00,0x20,0x09]);
 m.bus.load(0x800,[0x78,0xea,0x58,0xea]);
 m.bus.load(0x900,[0x40]);m.bus.load(0x920,[0x40]);
 m.cpu.step();m.cpu.requestIRQ();m.cpu.step();assert.equal(m.cpu.pc,0x802,'SEI masks IRQ');
 m.cpu.step();m.cpu.step();assert.equal(m.cpu.pc,0x920,'IRQ vector after CLI');
 m.cpu.requestIRQ(false);m.cpu.step();assert.equal(m.cpu.pc,0x803);
 m.cpu.requestNMI();m.cpu.step();assert.equal(m.cpu.pc,0x900,'NMI non-maskable');
});

test('RAM block validation refuses partial boundary writes',()=>{
 const m=new PagedMemory(4096);
 assert.throws(()=>m.writeBlock(4095,[1,2]),RangeError);
 assert.equal(m.read(4095),0);
 assert.throws(()=>m.readBlock(-1,2),RangeError);
 assert.throws(()=>m.readBlock(0,9_000_000),RangeError);
});

test('each documented NMOS opcode has a dispatch path and advances at least one virtual cycle',()=>{
 const catalog=new Apple2Infinity().cpu.legalOpcodes;
 for(const opcode of catalog){
  const m=new Apple2Infinity();
  m.bus.load(0x800,[opcode,0,0,0]);
  assert.doesNotThrow(()=>m.cpu.step(),'opcode $'+opcode.toString(16).padStart(2,'0'));
  assert.equal(m.cpu.instructions,1);
  assert.ok(m.bus.cycles>=2);
 }
});

test('6502 sets carry and zero on BCD subtraction and exposes reset vector',()=>{
 const m=new Apple2Infinity();
 m.bus.loadROM(0xfffc,[0x10,0x08]);m.cpu.resetFromVector();assert.equal(m.cpu.pc,0x0810);
 m.bus.load(0x0810,[0xf8,0x38,0xa9,0x00,0xe9,0x01]);
 for(let i=0;i<4;i++)m.cpu.step();
 assert.equal(m.cpu.a,0x99);assert.equal(m.cpu.p&1,0);assert.ok(m.cpu.p&0x80);
});

test('6502 flag transfers, branches and memory shifts preserve register semantics',()=>{
 const m=new Apple2Infinity();
 m.bus.load(0x800,[0xa9,0x80,0xaa,0x8a,0x0a,0x85,0x10,0x46,0x10,0xa5,0x10,0xc9,0x00,0xf0,0x02,0xa9,0xff,0x00]);
 m.cpu.run(50,{stopOnBrk:true});
 assert.equal(m.cpu.a,0x00);assert.equal(m.cpu.x,0x80);
 assert.equal(m.bus.read(0x10),0);assert.ok(m.cpu.p&2,'zero after compare');
});

test('browser workbench exposes bounded hex loader and step/run controls without external APIs',()=>{
 const html=readFileSync(new URL('../apple2-infinity/index.html',import.meta.url),'utf8');
 for(const id of ['programHex','loadProgram','stepProgram','runProgram','programStatus','run','dma','screen'])
  assert.ok(html.includes(`id="${id}"`),`missing ${id}`);
 assert.match(html,/bytes\.length>4096/);
 assert.match(html,/\.run\(2000,\{stopOnBrk:true\}\)/);
 assert.doesNotMatch(html,/https?:\/\/(?:.*)?api\./i,'offline page must not rely on remote API calls');
});


test('6502 stores write their destination without an unintended I/O read',()=>{
 const m=new Apple2Infinity();
 m.bus.load(0x800,[0xa9,0x2a,0x8d,0xf2,0xc0]);
 const old=m.bus.read.bind(m.bus);let destinationReads=0;
 m.bus.read=addr=>{if(addr===0xc0f2)destinationReads++;return old(addr);};
 m.cpu.step();m.cpu.step();
 assert.equal(destinationReads,0);
 assert.equal(m.sensors.dac,42);
});

test('IIe RAMRD and RAMWRT select distinct main and auxiliary banks',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.write(0x200,0x11);
 b.write(0xc005,0); // aux writes, main reads
 b.write(0x200,0x22);
 assert.equal(b.read(0x200),0x11);
 assert.equal(b.auxRam[0x200],0x22);
 assert.equal(b.read(0xc014)&0x80,0x80);
 b.write(0xc003,0);
 assert.equal(b.read(0x200),0x22);
 assert.equal(b.read(0xc013)&0x80,0x80);
 b.write(0xc004,0);b.write(0xc002,0);
 assert.equal(b.read(0x200),0x11);
 assert.equal(b.auxRam[0x200],0x22);
});

test('IIe ALTZP routes zero page and stack independently of RAMRD/RAMWRT',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.write(0x00,17);b.write(0x1ff,18);
 b.write(0xc003,0);b.write(0xc005,0);
 assert.equal(b.read(0x00),17);
 b.write(0xc009,0);b.write(0x00,33);b.write(0x1ff,34);
 assert.equal(b.read(0x00),33);
 assert.equal(b.auxRam[0x1ff],34);
 b.write(0xc008,0);
 assert.equal(b.read(0x00),17);
 assert.equal(b.read(0x1ff),18);
 assert.equal(b.read(0xc016)&128,0);
});

test('IIe 80STORE plus PAGE2 overrides general bank selection for text page 1',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.write(0x400,0x41);
 b.write(0xc001,0);b.write(0xc055,0);
 b.write(0x400,0x42);
 assert.equal(b.ram[0x400],0x41);
 assert.equal(b.auxRam[0x400],0x42);
 b.write(0xc003,0);b.write(0xc004,0);
 assert.equal(b.read(0x400),0x42,'80STORE takes priority over RAMRD');
 b.write(0xc054,0);
 assert.equal(b.read(0x400),0x41);
 b.write(0xc055,0);
 assert.equal(b.read(0xc018)&128,128);
 assert.equal(b.read(0xc01c)&128,128);
 assert.equal(b.read(0x800),0,'non-video RAM remains RAMRD controlled');
 b.write(0xc000,0);
 assert.equal(b.read(0xc018)&128,0);
});

test('IIe 80STORE high resolution page1 bank override requires HIRES',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.write(0x2000,0x11);
 b.write(0xc001,0);b.write(0xc055,0);
 b.write(0x2000,0x22);
 assert.equal(b.ram[0x2000],0x22,'HIRES disabled: PAGE2 should not override');
 b.write(0xc057,0);b.write(0x2000,0x33);
 assert.equal(b.auxRam[0x2000],0x33);
 assert.equal(b.ram[0x2000],0x22);
 b.read(0xc056);
 b.write(0x2000,0x44);
 assert.equal(b.ram[0x2000],0x44,'reading C056 toggles HIRES off');
});

test('IIe 80-column video interleaves aux and main text bytes',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 const addr=b.video.textAddress(0,0);
 b.auxRam[addr]=65;
 b.ram[addr]=66;
 b.auxRam[addr+1]=67;
 b.ram[addr+1]=68;
 b.write(0xc00d,0);
 assert.equal(b.video.frame().split('\n')[0].slice(0,4),'ABCD');
 assert.equal(b.video.frame().split('\n')[0].length,80);
 b.write(0xc00c,0);
 assert.equal(b.video.frame().split('\n')[0].length,40);
 assert.equal(b.video.frame().split('\n')[0][0],'B');
 assert.equal(b.read(0xc01f)&128,0);
});

test('IIe 40-column video shows text page2 or 80STORE-selected aux bank',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.ram[b.video.textAddress(0,0)]=65;
 b.ram[b.video.textAddress(0,0)+0x400]=66;
 b.auxRam[b.video.textAddress(0,0)]=67;
 assert.equal(b.video.frame().split('\n')[0][0],'A');
 b.write(0xc055,0);
 assert.equal(b.video.frame().split('\n')[0][0],'B');
 b.write(0xc001,0);
 assert.equal(b.video.frame().split('\n')[0][0],'A');
 b.video.put(0,0,'D');
 assert.equal(b.ram[b.video.textAddress(0,0)],68,'40-column scanout and writes use main RAM');
 assert.equal(b.auxRam[b.video.textAddress(0,0)],67,'80STORE still selects auxiliary CPU RAM');
 b.write(0xc054,0);
 assert.equal(b.video.frame().split('\n')[0][0],'D');
});

test('IIe C00X reads do not activate soft switches and C05X reads do',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.key('Z');
 assert.equal(b.read(0xc003),0xda,'soft switch write-only read is keyboard latch');
 assert.equal(b.read(0xc013)&128,0,'RAMRD must remain off after read');
 assert.equal(b.read(0xc010),0xda);
 assert.equal(b.read(0xc000)&128,0,'strobe cleared');
 b.read(0xc055);
 assert.equal(b.read(0xc01c)&128,128);
 b.read(0xc050);
 assert.equal(b.read(0xc01a)&128,0);
 b.read(0xc051);
 assert.equal(b.read(0xc01a)&128,128);
});

test('6502 STA $C010 clears the keyboard strobe',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.key('A');b.load(0x800,[0xa9,0x00,0x8d,0x10,0xc0]);
 m.cpu.step();m.cpu.step();
 assert.equal(b.read(0xc000),0x41);
});

test('browser workbench can switch 40/80 text columns, display page and 80STORE',()=>{
 const html=readFileSync(new URL('../apple2-infinity/index.html',import.meta.url),'utf8');
 for(const id of ['mmu','colMode','textPage','store80','screenMode'])
  assert.ok(html.includes('id="'+id+'"'),'missing '+id);
 assert.match(html,/vm\.bus\.write\(0xc00d\)/,'80-column switch must go through virtual I/O bus');
 assert.match(html,/vm\.bus\.write\(0xc055\)/,'PAGE2 switch must go through virtual I/O bus');
 assert.match(html,/vm\.bus\.write\(0xc001\)/,'80STORE switch must go through virtual I/O bus');
});

test('6502 instructions can write to auxiliary text RAM through IIe soft switches',()=>{
 const m=new Apple2Infinity();
 // LDA #'Q'; STA $C005 (RAMWRT on); STA $0400; STA $C004 (RAMWRT off); BRK
 m.bus.load(0x800,[0xa9,0x51,0x8d,0x05,0xc0,0x8d,0x00,0x04,0x8d,0x04,0xc0,0x00]);
 const result=m.cpu.run(20,{stopOnBrk:true});
 assert.equal(result.halted,true);
 assert.equal(m.bus.auxRam[0x400],0x51);
 assert.equal(m.bus.ram[0x400],0);
 m.bus.write(0xc00d,0);
 assert.equal(m.bus.video.frame().split('\n')[0][0],'Q');
});


test('language card defaults to ROM and reports bank/status',()=>{
 const b=new Apple2Infinity().bus;
 b.loadROM(0xd000,[0x91]);b.loadROM(0xe000,[0x92]);
 assert.equal(b.read(0xd000),0x91);assert.equal(b.read(0xe000),0x92);
 assert.equal(b.read(0xc011)&128,128);assert.equal(b.read(0xc012)&128,0);
 assert.equal(b.lc.writeEnabled,false);
});
test('language card bank1 and bank2 store distinct D000 data',()=>{
 const b=new Apple2Infinity().bus;
 b.read(0xc083);b.read(0xc083);b.write(0xd000,0x21);
 b.read(0xc08b);b.read(0xc08b);b.write(0xd000,0x11);
 assert.equal(b.read(0xc011)&128,0);assert.equal(b.read(0xd000),0x11);
 b.read(0xc080);assert.equal(b.read(0xd000),0x21);
 b.read(0xc088);assert.equal(b.read(0xd000),0x11);
 assert.equal(b.read(0xc012)&128,128);
});
test('language card E000 high RAM is common to D000 banks and write protected',()=>{
 const b=new Apple2Infinity().bus;b.read(0xc083);b.read(0xc083);
 b.write(0xe000,0x41);b.write(0xffff,0x51);b.read(0xc088);
 assert.equal(b.read(0xe000),0x41);assert.equal(b.read(0xffff),0x51);
 b.write(0xe000,0x99);assert.equal(b.read(0xe000),0x41);
});
test('ROM-read mode permits hidden LC RAM write only after two odd reads',()=>{
 const b=new Apple2Infinity().bus;b.loadROM(0xd000,[0xab]);
 b.read(0xc081);b.write(0xd000,0x11);
 assert.equal(b.lc.writeEnabled,false);
 b.read(0xc081);b.write(0xd000,0x22);
 assert.equal(b.read(0xd000),0xab);
 b.read(0xc080);assert.equal(b.read(0xd000),0x22);
});
test('even/write LC switch access cancels the write-enable prewrite sequence',()=>{
 const b=new Apple2Infinity().bus;
 b.read(0xc083);b.write(0xc083,0);b.read(0xc083);
 b.write(0xd000,0x11);b.read(0xc080);assert.equal(b.read(0xd000),0);
 b.read(0xc083);b.read(0xc082);b.read(0xc083);
 b.write(0xd000,0x22);b.read(0xc080);assert.equal(b.read(0xd000),0);
 b.read(0xc083);b.read(0xc083);b.write(0xd000,0x33);
 assert.equal(b.read(0xd000),0x33);
});
test('odd language-card switch writes cancel prewrite but retain an enabled write latch',()=>{
 const b=new Apple2Infinity().bus;
 b.read(0xc083);b.read(0xc083);
 assert.equal(b.lc.writeEnabled,true);
 b.write(0xc083,0);
 assert.equal(b.lc.prewrite,false);
 assert.equal(b.lc.writeEnabled,true);
 b.write(0xd000,0x5a);
 b.read(0xc080);
 assert.equal(b.read(0xd000),0x5a);
});
test('ALTZP routes language card high and low banks to independent auxiliary RAM',()=>{
 const b=new Apple2Infinity().bus;b.loadROM(0xd000,[0xcc]);
 b.read(0xc083);b.read(0xc083);b.write(0xd000,0x51);b.write(0xe000,0x61);
 b.write(0xc009);b.write(0xd000,0xa1);b.write(0xe000,0xb1);
 assert.equal(b.read(0xd000),0xa1);assert.equal(b.read(0xe000),0xb1);
 b.write(0xc008);assert.equal(b.read(0xd000),0x51);assert.equal(b.read(0xe000),0x61);
 b.read(0xc082);assert.equal(b.read(0xd000),0xcc);
});
test('language card C08X mirror registers select the proper bank',()=>{
 const b=new Apple2Infinity().bus;
 b.read(0xc087);b.read(0xc087);b.write(0xd123,0x88);
 b.read(0xc08c);assert.equal(b.read(0xd123),0);
 b.read(0xc084);assert.equal(b.read(0xd123),0x88);
});
test('6502 executes machine code written to virtual LC RAM',()=>{
 const m=new Apple2Infinity(),b=m.bus;
 b.load(0x800,[0xad,0x83,0xc0,0xad,0x83,0xc0,0xa9,0x77,0x8d,0x00,0xd0,
  0xa9,0xa9,0x8d,0x00,0xd0,0xa9,0x63,0x8d,0x01,0xd0,0x4c,0x00,0xd0]);
 for(let i=0;i<9;i++)m.cpu.step();
 assert.equal(m.cpu.pc,0xd000);m.cpu.step();assert.equal(m.cpu.a,0x63);
});
test('browser has LC controls and mapped C083/C08B double-read operations',()=>{
 const html=readFileSync(new URL('../apple2-infinity/index.html',import.meta.url),'utf8');
 for(const id of ['lcBank','lcMode','lcStatus'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/0xc083/);assert.match(html,/0xc08b/);
});

test('DMA browser control restores custom program bytes after its temporary transfer',()=>{
 const html=readFileSync(new URL('../apple2-infinity/index.html',import.meta.url),'utf8');
 const dma=html.slice(html.indexOf("$('dma').addEventListener"),html.indexOf("$('colMode').addEventListener"));
 const save=dma.indexOf('slice(0x0800,0x0808)'),overwrite=dma.indexOf('vm.bus.load(0x0800'),restore=dma.indexOf('vm.bus.ram.set(saved,0x0800)');
 assert.ok(save>=0&&save<overwrite&&overwrite<restore);
 assert.match(dma,/finally\{vm\.bus\.ram\.set\(saved,0x0800\);\}/);
});

test('disk mount keeps its original VM, drive and write permission across file reads',()=>{
 const html=readFileSync(new URL('../apple2-infinity/index.html',import.meta.url),'utf8');
 const mount=html.slice(html.indexOf("$('diskMount').addEventListener"),html.indexOf("$('diskROMMount').addEventListener"));
 const capture=mount.indexOf("const targetVM=vm,drive=targetVM.bus.disk.selected,writeProtected=!$('diskWritable').checked");
 const awaitRead=mount.indexOf('await file.arrayBuffer()');
 assert.ok(capture>=0&&capture<awaitRead,'capture target state before asynchronous read');
 assert.ok(mount.indexOf('if(vm!==targetVM)')>awaitRead,'reject a replaced VM after the read');
 assert.match(mount,/targetVM\.bus\.disk\.mount\(drive,bytes,\{writeProtected\}\)/);
});
