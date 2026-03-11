const {
Client,
GatewayIntentBits,
EmbedBuilder,
PermissionsBitField,
ActionRowBuilder,
ButtonBuilder,
ButtonStyle,
ChannelType
} = require("discord.js");

const fs = require("fs");

const client = new Client({
 intents:[
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers,
  GatewayIntentBits.GuildMessages,
  GatewayIntentBits.MessageContent
 ]
});

/* TOKEN DO BOT */
const TOKEN = "MTQ4MDY3NzM0OTAwMjQ0NDk5MA.GqGgqI.D41kpIbK92sNIf2LR_STCs0yY_PQtbY9N8gO1c";


/* PERMISSÕES */

const donoID = "1036675333052710942"; 


const cargosPermitidos = [
"1479383506072113213"

];

function temPermissao(member){
  if(member.id === donoID) return true;
   return member.roles.cache.some(role =>
  cargosPermitidos.includes(role.id)
 );

}




/* CANAIS */
const canalHierarquia = "1479383841452851200";
const canalTicket = "1479383860062982185";
const canalLogs = "1479383718526193775";
const canalPromocao = "1479383812096921802";
const canalRebaixamento = "1479384221024784474";
const canalAvisos = "1479383784548728925";

/* CATEGORIA DOS TICKETS */
const categoriaTickets = "1479383629846282301";

/* HIERARQUIA */
const cargosHierarquia = [
"1479383527588892802",
"1479383516721446983",
"1479383506072113213",
"1479383494420332636",
"1479383483506757712",
"1480668630025900042",
"1480668746472226897",
"1479383459951542376"
];

/* CONTADOR DE TICKETS */

let contadorTicket = 1;

if(fs.existsSync("tickets.json")){
 const data = JSON.parse(fs.readFileSync("tickets.json"));
 contadorTicket = data.contador;
}

/* ================= HIERARQUIA ================= */

async function atualizarHierarquia(guild){

 const canal = guild.channels.cache.get(canalHierarquia);
 if(!canal) return;

 const embed = new EmbedBuilder()
 .setTitle("Hierarquia COE")
 .setColor(0x2b2d31)
 .setDescription("Atualizado automaticamente");

 for(const cargoID of cargosHierarquia){

  const role = guild.roles.cache.get(cargoID);
  if(!role) continue;

  const membros = role.members.map(m=>`<@${m.id}>`).join("\n") || "Ninguém";

  embed.addFields({
   name:`${role.name} (${role.members.size})`,
   value:membros
  });

 }

 const mensagens = await canal.messages.fetch({limit:10});
 const msg = mensagens.find(m=>m.author.bot);

 if(msg){
  msg.edit({embeds:[embed]});
 }else{
  canal.send({embeds:[embed]});
 }

}

/* ================= CRIAR TICKET ================= */

async function criarTicket(interaction){

 await interaction.deferReply({ephemeral:true});

 const guild = interaction.guild;

 const numero = contadorTicket++;

 fs.writeFileSync("tickets.json", JSON.stringify({contador:contadorTicket}));

 const canal = await guild.channels.create({
  name:`ticket-${numero}`,
  type:ChannelType.GuildText,
  parent:categoriaTickets,
  permissionOverwrites:[
   {
    id:guild.id,
    deny:[PermissionsBitField.Flags.ViewChannel]
   },
   {
    id:interaction.user.id,
    allow:[
     PermissionsBitField.Flags.ViewChannel,
     PermissionsBitField.Flags.SendMessages
    ]
   }
  ]
 });

 const row = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
  .setCustomId("fechar_ticket")
  .setLabel("🔒 Fechar Ticket")
  .setStyle(ButtonStyle.Danger)
 );

 await canal.send({
  content:`🎫 Ticket aberto por <@${interaction.user.id}>`,
  components:[row]
 });

 interaction.editReply(`✅ Ticket criado: ${canal}`);

}

/* ================= INTERAÇÕES ================= */

client.on("interactionCreate", async interaction=>{

 if(!interaction.isButton()) return;

 if(interaction.customId === "abrir_ticket"){
  criarTicket(interaction);
 }

 if(interaction.customId === "fechar_ticket"){

  const mensagens = await interaction.channel.messages.fetch({limit:100});

  const transcript = mensagens
  .map(m=>`${m.author.tag}: ${m.content}`)
  .reverse()
  .join("\n");

  const canal = interaction.guild.channels.cache.get(canalLogs);

  if(canal){
   canal.send({
    content:`📄 Transcript do ${interaction.channel.name}\n\`\`\`\n${transcript}\n\`\`\``
   });
  }

  interaction.channel.delete();

 }

});

/* ================= ATUALIZA HIERARQUIA ================= */

client.on("guildMemberUpdate", async (oldMember,newMember)=>{

 const guild = newMember.guild;

 const cargoAntigo = cargosHierarquia.find(c =>
  oldMember.roles.cache.has(c)
 );

 const cargoNovo = cargosHierarquia.find(c =>
  newMember.roles.cache.has(c)
 );

 if(!cargoAntigo && !cargoNovo) return;

 const indexAntigo = cargosHierarquia.indexOf(cargoAntigo);
 const indexNovo = cargosHierarquia.indexOf(cargoNovo);

 if(indexAntigo === indexNovo) return;

 const canalPromo = guild.channels.cache.get(canalPromocao);
 const canalRebaix = guild.channels.cache.get(canalRebaixamento);

 if(indexNovo < indexAntigo){

  if(canalPromo){
   canalPromo.send(`📈 **PROMOÇÃO**

👤 Usuário: <@${newMember.id}>
⬆️ Novo cargo: <@&${cargoNovo}>`);
  }

 }

 if(indexNovo > indexAntigo){

  if(canalRebaix){
   canalRebaix.send(`📉 **REBAIXAMENTO**

👤 Usuário: <@${newMember.id}>
⬇️ Novo cargo: <@&${cargoNovo}>`);
  }

 }

 atualizarHierarquia(guild);

});

/* ================= COMANDOS ================= */

client.on("messageCreate", async message=>{

 if(message.author.bot) return;

 if(!temPermissao(message.member)) return;
 
 
                      /* PROMOVER */

 if(message.content.startsWith("!promover")){

  const user = message.mentions.members.first();
  const cargoID = message.content.split(" ")[2];

  if(!user) return message.reply("Marque o usuário.");
  if(!cargoID) return message.reply("Informe o ID do cargo.");

  const role = message.guild.roles.cache.get(cargoID);

  if(!role) return message.reply("Cargo não encontrado.");

  await user.roles.add(role);

  message.channel.send(`📈 ${user} promovido para **${role.name}**`);

 }

 /* REBAIXAR */

 if(message.content.startsWith("!rebaixar")){

  const user = message.mentions.members.first();
  const cargoID = message.content.split(" ")[2];

  if(!user) return message.reply("Marque o usuário.");
  if(!cargoID) return message.reply("Informe o ID do cargo.");

  const role = message.guild.roles.cache.get(cargoID);

  if(!role) return message.reply("Cargo não encontrado.");

  await user.roles.remove(role);

  message.channel.send(`📉 ${user} rebaixado removendo **${role.name}**`);

 }

 /* AVISO PERSONALIZADO */

 if(message.content.startsWith("!aviso")){

  const texto = message.content.replace("!aviso","").trim();

  if(!texto) return message.reply("Escreva o aviso.");

  const canal = message.guild.channels.cache.get(canalAvisos);

  if(!canal) return message.reply("Canal de avisos não encontrado.");

  const embed = new EmbedBuilder()
  .setTitle("📢 COMUNICADO OFICIAL")
  .setColor(0xff0000)
  .setDescription(texto)
  .setFooter({text:`Aviso enviado por ${message.author.tag}`})
  .setTimestamp();

  canal.send({
   content:"@everyone",
   embeds:[embed],
   allowedMentions:{parse:["everyone"]}
  });

  message.delete();

 }

});

/* ================= BOT ONLINE ================= */

client.on("clientReady", async ()=>{

 console.log("Bot online!");

 const guild = client.guilds.cache.first();

 await guild.members.fetch();

 atualizarHierarquia(guild);

 const canal = guild.channels.cache.get(canalTicket);

 if(canal){

  const row = new ActionRowBuilder().addComponents(
   new ButtonBuilder()
   .setCustomId("abrir_ticket")
   .setLabel("🎫 Abrir Ticket")
   .setStyle(ButtonStyle.Primary)
  );

  const embed = new EmbedBuilder()
  .setTitle("Suporte")
  .setDescription("Clique no botão abaixo para abrir um ticket.")
  .setColor(0x2b2d31);

  canal.send({
   embeds:[embed],
   components:[row]
  });

 }

});

client.login(TOKEN);