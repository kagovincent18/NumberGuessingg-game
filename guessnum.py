import random
secret_number= random.randint(0, 100)
attempts=0

def main():
    secret_number= random.randint(0, 100)
    attempts=0
    
    show_menu()

    while True:
        number=guess_number()
        attempts += 1

        if get_answer(number, secret_number):
            print("🎊You Win! You guessed it in",attempts,"attempts.")
            break


def show_menu():
    print("Number Guessing Game")
    print("I'm thinking of a number")


def guess_number():
    number=int(input("Enter your number"))
    return number

def get_answer(number, secret_number):

        if number<secret_number:
            print("Too low! Try again!!!")
            return False
        elif number > secret_number:
            print("Too high! Try again!!!")
            return False
        else:
            print("You guessed it Right🎊🎊🎊")
            return True
        

main()