import os
from PIL import Image, ImageDraw

def create_tileset():
    # 16x16 tileset: 128x16 (8 tiles)
    # 0: Grass, 1: Dark Grass, 2: Stone Floor, 3: Wall/Brick, 4: Dirt, 5: Fence, 6: Flower, 7: Water
    img = Image.new("RGBA", (128, 16), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Tile 0: Warm Grass (Stardew style)
    draw.rectangle([0, 0, 15, 15], fill=(114, 161, 74))
    for x, y in [(2,3), (5,12), (12,4), (9,9), (3,10), (14,13)]:
        draw.point((x, y), fill=(84, 126, 50))
    for x, y in [(4,2), (10,3), (7,11), (13,8)]:
        draw.point((x, y), fill=(145, 196, 92))

    # Tile 1: Dark Grass/Detail
    draw.rectangle([16, 0, 31, 15], fill=(94, 141, 54))
    for x, y in [(18,4), (25,2), (28,10), (20,12)]:
        draw.point((x, y), fill=(64, 100, 35))

    # Tile 2: Stone Floor
    draw.rectangle([32, 0, 47, 15], fill=(140, 142, 145))
    draw.rectangle([33, 1, 46, 14], fill=(160, 162, 165))
    draw.line([(32, 0), (47, 0)], fill=(110, 112, 115))
    draw.line([(32, 0), (32, 15)], fill=(110, 112, 115))
    for x, y in [(35,4), (42,5), (38,10), (44,12)]:
        draw.point((x, y), fill=(120, 122, 125))

    # Tile 3: Brick Wall
    draw.rectangle([48, 0, 63, 15], fill=(102, 57, 49))
    draw.line([(48, 5), (63, 5)], fill=(71, 37, 32))
    draw.line([(48, 10), (63, 10)], fill=(71, 37, 32))
    for x in [54, 60]: draw.line([(x, 0), (x, 4)], fill=(71, 37, 32))
    for x in [51, 57]: draw.line([(x, 5), (x, 9)], fill=(71, 37, 32))
    for x in [55, 61]: draw.line([(x, 10), (x, 15)], fill=(71, 37, 32))

    # Tile 4: Dirt Path
    draw.rectangle([64, 0, 79, 15], fill=(155, 118, 83))
    for x, y in [(66,3), (74,5), (71,11), (77,10), (68,13)]:
        draw.point((x, y), fill=(120, 88, 56))

    # Tile 5: Wooden Fence
    draw.rectangle([80, 0, 95, 15], fill=(0, 0, 0, 0))
    draw.rectangle([82, 4, 85, 15], fill=(139, 90, 43))
    draw.rectangle([90, 4, 93, 15], fill=(139, 90, 43))
    draw.line([(80, 6), (95, 6)], fill=(110, 70, 30))
    draw.line([(80, 11), (95, 11)], fill=(110, 70, 30))

    # Tile 6: Flowers
    draw.rectangle([96, 0, 111, 15], fill=(114, 161, 74))
    for px, py, c in [(99,5, (230,70,70)), (106,4, (240,220,60)), (102,11, (240,220,60)), (108,10, (230,70,70))]:
        draw.rectangle([px, py, px+1, py+1], fill=c)

    # Tile 7: Water
    draw.rectangle([112, 0, 127, 15], fill=(54, 115, 186))
    draw.line([(114, 4), (119, 4)], fill=(86, 155, 222))
    draw.line([(120, 11), (125, 11)], fill=(86, 155, 222))

    img.save("www/assets/tileset.png")
    print("Generated www/assets/tileset.png")

def create_hero_spritesheet(filename, primary_col, accent_col, hat_col=None):
    # 16x24 per frame. 4 directions (Down, Up, Left, Right) x 4 frames (Idle, Walk1, Idle2, Walk2) = 64x96
    img = Image.new("RGBA", (64, 96), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    for row, dir_name in enumerate(["DOWN", "UP", "LEFT", "RIGHT"]):
        for col in range(4):
            x0 = col * 16
            y0 = row * 24
            is_step = (col % 2 == 1)
            step_alt = (col == 3)

            # Shadow
            draw.ellipse([x0+3, y0+20, x0+12, y0+23], fill=(0, 0, 0, 60))

            # Body / Tunic
            body_y = y0 + 11
            draw.rectangle([x0+4, body_y, x0+11, y0+19], fill=primary_col)
            
            # Head / Hair
            head_y = y0 + 4
            draw.rectangle([x0+4, head_y, x0+11, head_y+6], fill=(242, 197, 145)) # Skin

            # Face / Details based on direction
            if dir_name == "DOWN":
                draw.rectangle([x0+4, head_y, x0+11, head_y+2], fill=accent_col) # Hair/Helm
                draw.point((x0+5, head_y+4), fill=(60, 40, 20)) # Eye L
                draw.point((x0+10, head_y+4), fill=(60, 40, 20)) # Eye R
                draw.rectangle([x0+4, y0+11, x0+11, y0+13], fill=accent_col) # Collar
            elif dir_name == "UP":
                draw.rectangle([x0+4, head_y, x0+11, head_y+6], fill=accent_col) # Back hair/helm
            elif dir_name == "LEFT":
                draw.rectangle([x0+4, head_y, x0+7, head_y+3], fill=accent_col) # Side hair
                draw.point((x0+5, head_y+4), fill=(60, 40, 20)) # Eye
                draw.rectangle([x0+4, y0+11, x0+7, y0+18], fill=accent_col)
            elif dir_name == "RIGHT":
                draw.rectangle([x0+8, head_y, x0+11, head_y+3], fill=accent_col) # Side hair
                draw.point((x0+10, head_y+4), fill=(60, 40, 20)) # Eye
                draw.rectangle([x0+8, y0+11, x0+11, y0+18], fill=accent_col)

            # Hat / Special feature
            if hat_col:
                draw.polygon([(x0+7, y0+1), (x0+3, y0+6), (x0+12, y0+6)], fill=hat_col)
                draw.line([(x0+2, y0+6), (x0+13, y0+6)], fill=(220, 180, 50))

            # Feet / Legs
            leg_y = y0 + 20
            if is_step:
                if step_alt:
                    draw.rectangle([x0+4, leg_y, x0+6, leg_y+2], fill=(40, 30, 20))
                    draw.rectangle([x0+9, leg_y-1, x0+11, leg_y+1], fill=(40, 30, 20))
                else:
                    draw.rectangle([x0+4, leg_y-1, x0+6, leg_y+1], fill=(40, 30, 20))
                    draw.rectangle([x0+9, leg_y, x0+11, leg_y+2], fill=(40, 30, 20))
            else:
                draw.rectangle([x0+4, leg_y, x0+6, leg_y+2], fill=(40, 30, 20))
                draw.rectangle([x0+9, leg_y, x0+11, leg_y+2], fill=(40, 30, 20))

    img.save(f"www/assets/{filename}")
    print(f"Generated www/assets/{filename}")

def create_enemy_sprite():
    # Goblin dummy enemy: 16x24, 4 directions x 2 frames = 32x96
    img = Image.new("RGBA", (32, 96), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    for row, dir_name in enumerate(["DOWN", "UP", "LEFT", "RIGHT"]):
        for col in range(2):
            x0 = col * 16
            y0 = row * 24
            # Shadow
            draw.ellipse([x0+4, y0+20, x0+11, y0+23], fill=(0, 0, 0, 50))
            # Green skin
            draw.rectangle([x0+5, y0+6, x0+10, y0+11], fill=(74, 138, 50))
            # Eyes
            if dir_name == "DOWN":
                draw.point((x0+6, y0+8), fill=(240, 210, 30))
                draw.point((x0+9, y0+8), fill=(240, 210, 30))
            # Ragged clothes
            draw.rectangle([x0+4, y0+12, x0+11, y0+19], fill=(112, 70, 36))
            # Tiny club/weapon
            draw.rectangle([x0+12, y0+10, x0+14, y0+16], fill=(150, 110, 60))
            # Legs
            draw.rectangle([x0+5, y0+20, x0+6, y0+22], fill=(74, 138, 50))
            draw.rectangle([x0+9, y0+20, x0+10, y0+22], fill=(74, 138, 50))

    img.save("www/assets/enemy_goblin.png")
    print("Generated www/assets/enemy_goblin.png")

if __name__ == "__main__":
    os.makedirs("www/assets", exist_ok=True)
    create_tileset()
    create_hero_spritesheet("hero_warrior.png", (186, 45, 45), (150, 155, 165))   # Red, Silver armor
    create_hero_spritesheet("hero_thief.png", (50, 135, 75), (200, 130, 50))      # Green, Brown bandana
    create_hero_spritesheet("hero_black_mage.png", (35, 75, 160), (45, 45, 45), hat_col=(30, 60, 140)) # Blue robe, hat
    create_hero_spritesheet("hero_white_mage.png", (230, 225, 220), (186, 45, 45)) # White, Red triangles
    create_enemy_sprite()